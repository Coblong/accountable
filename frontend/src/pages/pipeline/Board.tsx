import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { keys, moveDealRequest, refreshAll } from "../../api/queries";
import type { Deal, Stage } from "../../api/types";
import { STAGE_LABELS } from "../../components/Pill";
import { useToast } from "../../components/Toasts";
import {
  columnTotals,
  fullIndexForDrop,
  groupByStage,
  matchesFilter,
  moveCard,
  OPEN_STAGES,
  STAGES,
  undoMove,
  type BoardFilter,
} from "../../lib/pipeline";
import { Column } from "./Column";
import { DealCardView } from "./DealCard";

type Items = Record<Stage, number[]>;

interface Props {
  deals: Deal[];
  today: string;
  usual: Record<Stage, number>;
  search: string;
  filter: BoardFilter;
  onAdd: (stage: Stage) => void;
}

interface MoveArgs {
  id: number;
  stage: Stage;
  index: number;
  previous: Deal[];
}

/** PIP-3 to PIP-7: six columns, drag and drop by pointer or keyboard, optimistic moves. */
export function Board({ deals, today, usual, search, filter, onAdd }: Props) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [dragItems, setDragItems] = useState<Items | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const dragging = useRef(false);

  const columns = useMemo(() => groupByStage(deals), [deals]);
  const visibleIds = useMemo(
    () => Object.fromEntries(STAGES.map((s) => [s, columns[s].filter((d) => matchesFilter(d, search, filter, today)).map((d) => d.id)])) as Items,
    [columns, search, filter, today],
  );
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);
  const items = dragItems ?? visibleIds;

  // Moves still waiting for the server. The board reloads only when none are left, so a
  // reload can't undo a move that hasn't been saved yet.
  const pendingMoves = useRef(0);

  const move = useMutation({
    mutationFn: ({ id, stage, index }: MoveArgs) => moveDealRequest(id, stage, index),
    onMutate: () => {
      pendingMoves.current += 1;
    },
    onError: (_error, args) => {
      // PIP-4: the card goes back and an error shows. Only this card: any move made since stays.
      queryClient.setQueryData<Deal[]>(keys.deals, (current) => (current ? undoMove(current, args.previous, args.id) : args.previous));
      toast("Couldn't move the deal, so it's back where it was. Try again.", { error: true });
    },
    onSettled: () => {
      pendingMoves.current -= 1;
      if (pendingMoves.current === 0) void refreshAll(queryClient);
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  const findStage = (id: UniqueIdentifier, from: Items): Stage | null => {
    if (typeof id === "string" && id.startsWith("column:")) return id.slice("column:".length) as Stage;
    return STAGES.find((s) => from[s].includes(Number(id))) ?? null;
  };

  const reset = () => {
    setDragItems(null);
    setActiveId(null);
    // A click can follow the pointer up; ignore it.
    setTimeout(() => {
      dragging.current = false;
    }, 0);
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    dragging.current = true;
    setActiveId(Number(active.id));
    setDragItems(visibleIds);
  };

  // Move the card into another column as it passes over it, so the placeholder shows there.
  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragItems) return;
    const from = findStage(active.id, dragItems);
    const to = findStage(over.id, dragItems);
    if (!from || !to || from === to) return;
    setDragItems((current) => {
      if (!current) return current;
      const id = Number(active.id);
      const target = current[to];
      let index = target.length;
      if (typeof over.id === "number") {
        const overIndex = target.indexOf(over.id);
        const below =
          active.rect.current.translated !== null && active.rect.current.translated.top > over.rect.top + over.rect.height / 2;
        index = overIndex >= 0 ? overIndex + (below ? 1 : 0) : target.length;
      }
      return {
        ...current,
        [from]: current[from].filter((x) => x !== id),
        [to]: [...target.slice(0, index), id, ...target.slice(index)],
      };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = Number(active.id);
    const current = dragItems;
    const card = byId.get(id);
    if (!over || !current || !card) return reset();
    const stage = findStage(over.id, current);
    if (!stage) return reset();

    let list = current[stage];
    const oldIndex = list.indexOf(id);
    const overIndex = typeof over.id === "number" ? list.indexOf(over.id) : -1;
    if (oldIndex >= 0 && overIndex >= 0 && oldIndex !== overIndex) list = arrayMove(list, oldIndex, overIndex);

    // PIP-7: map the place among visible cards to a place in the full column.
    const visibleWithout = list.filter((x) => x !== id);
    const fullWithout = columns[stage].map((d) => d.id).filter((x) => x !== id);
    const index = fullIndexForDrop(fullWithout, visibleWithout, list.indexOf(id));

    const unchanged = stage === card.stage && columns[stage].findIndex((d) => d.id === id) === index;
    if (unchanged) return reset();

    // PIP-4: show the move straight away, before the server answers.
    const previous = queryClient.getQueryData<Deal[]>(keys.deals) ?? deals;
    void queryClient.cancelQueries({ queryKey: keys.deals });
    queryClient.setQueryData<Deal[]>(keys.deals, moveCard(previous, id, stage, index, today, usual));
    reset();
    move.mutate({ id, stage, index, previous });
  };

  const openDeal = (deal: Deal) => {
    if (dragging.current) return;
    navigate(`/deals/${deal.id}`);
  };

  const active = activeId !== null ? byId.get(activeId) : undefined;

  // What screen readers hear, in words rather than IDs.
  const nameOf = (id: UniqueIdentifier) => byId.get(Number(id))?.name ?? "The deal";
  const stageOf = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return null;
    const stage = findStage(id, items);
    return stage ? STAGE_LABELS[stage] : null;
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}. Use the arrow keys to move it and Space to drop it.`,
    onDragOver: ({ active: a, over }) => (over ? `${nameOf(a.id)} is over the ${stageOf(over.id)} column.` : `${nameOf(a.id)} is not over a column.`),
    onDragEnd: ({ active: a, over }) => (over ? `${nameOf(a.id)} was dropped in the ${stageOf(over.id)} column.` : `${nameOf(a.id)} was put back.`),
    onDragCancel: ({ active: a }) => `Moving ${nameOf(a.id)} was cancelled. It's back where it was.`,
  };

  return (
    <DndContext
      sensors={sensors}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: "To move this deal, press Space. Use the arrow keys to move it, then Space to drop it, or Escape to cancel. Press Enter to open it.",
        },
      }}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={reset}
    >
      <div className="board">
        {STAGES.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            open={OPEN_STAGES.includes(stage)}
            totals={columnTotals(columns[stage])}
            probability={usual[stage]}
            cards={items[stage].map((id) => byId.get(id)).filter((d): d is Deal => Boolean(d))}
            today={today}
            onOpen={openDeal}
            onAdd={onAdd}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{active ? <DealCardView deal={active} today={today} overlay /> : null}</DragOverlay>
    </DndContext>
  );
}
