import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import type { Deal, Stage } from "../../api/types";
import { STAGE_LABELS } from "../../components/Pill";
import { formatMoney } from "../../lib/money";
import type { Totals } from "../../lib/pipeline";
import { DealCard } from "./DealCard";

interface Props {
  stage: Stage;
  open: boolean;
  /** Totals cover every deal in the column, whatever the filter hides (PIP-7). */
  totals: Totals;
  boardValue: number;
  cards: Deal[];
  today: string;
  onOpen: (deal: Deal) => void;
  onAdd: (stage: Stage) => void;
}

export const columnDropId = (stage: Stage) => `column:${stage}`;

export function Column({ stage, open, totals, boardValue, cards, today, onOpen, onAdd }: Props) {
  const { setNodeRef } = useDroppable({ id: columnDropId(stage) });
  const label = STAGE_LABELS[stage];
  const share = boardValue > 0 ? Math.round((totals.value / boardValue) * 100) : 0;

  return (
    <section className={`col${open ? "" : " closed"}`} aria-label={`${label} column`} data-testid={`column-${stage}`}>
      <header className="ch">
        <div className="row">
          {open ? <h2 className="nm">{label}</h2> : <h2 className={`pill ${stage === "won" ? "pill-lime" : "pill-coral"}`}>{label}</h2>}
          <span className="cnt" data-testid="column-count" aria-label={`${totals.count} deals`}>
            {totals.count}
          </span>
        </div>
        <div className="val">
          <span data-testid="column-value" style={{ fontSize: "inherit", color: "inherit" }}>
            {formatMoney(totals.value)}
          </span>
          {open && (
            <span>
              {" "}
              · <span data-testid="column-expected">{formatMoney(totals.expected)}</span> exp.
            </span>
          )}
        </div>
        {open && (
          <div className="share" title={`${share}% of the open pipeline`}>
            <i style={{ width: `${share}%` }} />
          </div>
        )}
      </header>
      <SortableContext id={stage} items={cards.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="col-list" data-testid="column-cards">
          {cards.map((deal) => (
            <DealCard key={deal.id} deal={deal} today={today} onOpen={onOpen} />
          ))}
          <button type="button" className="addrow" onClick={() => onAdd(stage)} aria-label={`Add deal to ${label}`}>
            <Plus size={14} strokeWidth={2.5} aria-hidden="true" /> Add deal
          </button>
        </div>
      </SortableContext>
    </section>
  );
}
