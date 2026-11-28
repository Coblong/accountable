import type { Stage, Status } from "../api/types";

export const STATUS_LABELS: Record<Status, string> = { lead: "Lead", qualified: "Qualified", customer: "Customer" };

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

const STATUS_CLASS: Record<Status, string> = { lead: "pill-outline", qualified: "pill-cyan", customer: "pill-lime" };

export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill ${STATUS_CLASS[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function StagePill({ stage }: { stage: Stage }) {
  const cls = stage === "won" ? "pill-lime" : stage === "lost" ? "pill-coral" : "pill-paper";
  return <span className={`pill ${cls}`}>{STAGE_LABELS[stage]}</span>;
}

/** "Late" or "Overdue" in coral text. Before a date it ends with " · "; on its own, pass `alone`. */
export function Flag({ children, alone }: { children: string; alone?: boolean }) {
  return <span className="flag">{alone ? children : `${children} · `}</span>;
}
