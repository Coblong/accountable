import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { KeyboardEvent } from "react";
import type { Deal } from "../../api/types";
import { STAGE_LABELS, Tag } from "../../components/Pill";
import { formatDate, isLate } from "../../lib/dates";
import { formatMoney } from "../../lib/money";

interface ViewProps {
  deal: Deal;
  today: string;
  overlay?: boolean;
  placeholder?: boolean;
}

export function cardLabel(deal: Deal) {
  return `${deal.name}, ${deal.organization_name ?? deal.contact_name ?? "no organisation"}, ${formatMoney(deal.value_pence)}, ${STAGE_LABELS[deal.stage]}`;
}

/** The card's contents: name and value, then organisation (or contact) and close date. */
export function DealCardView({ deal, today, overlay, placeholder }: ViewProps) {
  const late = isLate(deal, today);
  const classes = ["card", deal.stage === "lost" ? "lost" : "", overlay ? "overlay" : "", placeholder ? "placeholder" : ""].filter(Boolean);
  const view = (
    <div className={classes.join(" ")} aria-hidden={overlay || undefined}>
      <CardBody deal={deal} today={today} late={late} />
    </div>
  );
  // dnd-kit measures the overlay's first element. Keep that one unrotated, so the tilt
  // doesn't shift the measured box and send keyboard moves the wrong way.
  return overlay ? <div className="overlay-frame">{view}</div> : view;
}

function CardBody({ deal, today, late }: { deal: Deal; today: string; late: boolean }) {
  return (
    <>
      <span className="nm">{deal.name}</span>
      <span className="v">{formatMoney(deal.value_pence)}</span>
      <span className="who">{deal.organization_name ?? deal.contact_name ?? "No organisation"}</span>
      <span className={`dt${late ? " late" : ""}`}>
        {late && <Tag>Late</Tag>} {deal.close_date ? formatDate(deal.close_date, today) : "No date"}
      </span>
    </>
  );
}

interface CardProps {
  deal: Deal;
  today: string;
  onOpen: (deal: Deal) => void;
}

/** A draggable card. Click or Enter opens the deal; Space picks it up (PIP-6). */
export function DealCard({ deal, today, onOpen }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  const late = isLate(deal, today);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" && !isDragging) {
      event.preventDefault();
      onOpen(deal);
      return;
    }
    listeners?.onKeyDown?.(event);
  };

  const classes = ["card", deal.stage === "lost" ? "lost" : "", isDragging ? "placeholder" : ""].filter(Boolean);

  return (
    <div
      ref={setNodeRef}
      className={classes.join(" ")}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      data-testid="deal-card"
      data-deal-id={deal.id}
      title={`${deal.name}: ${formatMoney(deal.value_pence)} at ${deal.probability}% probability`}
      {...attributes}
      {...listeners}
      aria-label={cardLabel(deal)}
      onKeyDown={onKeyDown}
      onClick={() => onOpen(deal)}
    >
      <CardBody deal={deal} today={today} late={late} />
    </div>
  );
}
