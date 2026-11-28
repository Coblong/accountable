// Small pieces shared by the record pages.

import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Deal } from "../api/types";
import { StagePill, Flag } from "../components/Pill";
import { formatDate } from "../lib/dates";
import { formatMoney } from "../lib/money";

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd>{empty ? <span className="none">None</span> : children}</dd>
    </div>
  );
}

export function DealList({ deals, today, empty, who }: { deals: Deal[]; today: string; empty: string; who: "organisation" | "contact" }) {
  if (deals.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="mini-list">
      {deals.map((d) => (
        <li key={d.id}>
          <div style={{ minWidth: 0 }}>
            <Link to={`/deals/${d.id}`} style={{ fontWeight: 700 }}>
              {d.name}
            </Link>
            <div className="who">{who === "contact" ? (d.contact_name ?? "No contact") : (d.organization_name ?? "No organisation")}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <StagePill stage={d.stage} />
            <span className="figure">{formatMoney(d.value_pence)}</span>
            {d.close_date && (
              <span className={`figure muted${d.late ? " late-text" : ""}`}>
                {d.late && <Flag>Late</Flag>}
                {formatDate(d.close_date, today)}
              </span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
