import { Link } from "react-router";
import type { Dashboard } from "../../api/types";
import { STAGE_LABELS } from "../../components/Pill";
import { formatMoney, formatMoneyShort } from "../../lib/money";

/** DSH-5: the value now at each stage, as bars sized against the largest. Each row opens the pipeline. */
export function StageBars({ stages }: { stages: Dashboard["stages"] }) {
  const largest = Math.max(0, ...stages.map((s) => s.value_pence));
  return (
    <section className="panel stage-panel" aria-labelledby="stages-title">
      <h2 className="panel-title" id="stages-title">
        Pipeline by stage
        <span className="label">Value at each stage now</span>
      </h2>
      {stages.map((s) => {
        const open = s.share !== null;
        const deals = `${s.count} ${s.count === 1 ? "deal" : "deals"}`;
        const width = largest > 0 ? (100 * s.value_pence) / largest : 0;
        const kind = s.stage === "won" ? " won split" : s.stage === "lost" ? " lost" : "";
        return (
          <Link
            key={s.stage}
            to="/pipeline"
            className={`stage-row${kind}`}
            data-testid={`stage-block-${s.stage}`}
            aria-label={`${STAGE_LABELS[s.stage]}: ${formatMoney(s.value_pence)}, ${deals}${open ? "" : " closed in the last 12 months"}. Open the pipeline`}
          >
            <span className="nm">{STAGE_LABELS[s.stage]}</span>
            <span className="track" aria-hidden="true">
              {s.value_pence > 0 && <i style={{ width: `${width}%` }} />}
            </span>
            <span className="v">{formatMoney(s.value_pence)}</span>
            <span className="c">{open ? `${deals} · ${formatMoneyShort(s.expected_pence)} exp.` : `${deals}, 12 months`}</span>
          </Link>
        );
      })}
    </section>
  );
}
