import type { Dashboard } from "../../api/types";
import { formatMoney, formatMoneyShort } from "../../lib/money";

const money = (pence: number) => (pence >= 100_000_000 ? formatMoneyShort(pence) : formatMoney(pence));

/** DSH-2 and DSH-4: four figures straight on the paper. */
export function HeadlineFigures({ headline }: { headline: Dashboard["headline"] }) {
  const cells = [
    {
      id: "open",
      label: "Open pipeline",
      figure: money(headline.open_value_pence),
      context: `${headline.open_count} open ${headline.open_count === 1 ? "deal" : "deals"}, ${headline.late_count} late`,
    },
    { id: "expected", label: "Expected", figure: money(headline.expected_pence), context: "Value times probability" },
    {
      id: "won",
      label: "Won this month",
      figure: money(headline.won_this_month_pence),
      context: (
        <>
          <span className="up">{money(headline.won_12m_pence)}</span> in the last 12 months
        </>
      ),
    },
    {
      id: "win-rate",
      label: "Win rate",
      figure: headline.win_rate === null ? "None yet" : `${headline.win_rate}%`,
      context: "Won out of closed, last 12 months",
    },
  ];

  return (
    <section className="kpis" aria-label="Headline figures">
      {cells.map((cell) => (
        <div key={cell.id} data-testid={`headline-${cell.id}`}>
          <div className="label">{cell.label}</div>
          <div className="big" data-testid={`headline-${cell.id}-figure`}>
            {cell.figure}
          </div>
          <div className="ctx">{cell.context}</div>
        </div>
      ))}
    </section>
  );
}
