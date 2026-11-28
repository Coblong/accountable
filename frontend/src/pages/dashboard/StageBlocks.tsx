import { Link } from "react-router";
import type { Dashboard } from "../../api/types";
import { STAGE_LABELS } from "../../components/Pill";
import { formatMoneyShort } from "../../lib/money";

/** DSH-5: the value now at each stage, as arrow shapes. Each opens the pipeline. */
export function StageBlocks({ stages }: { stages: Dashboard["stages"] }) {
  return (
    <section className="panel" aria-labelledby="stages-title">
      <h2 className="panel-title" id="stages-title">
        Pipeline by stage
        <span className="label">Open value, expected revenue and share of the open pipeline</span>
      </h2>
      <div className="flow">
        {stages.map((s) => {
          const open = s.share !== null;
          const deals = `${s.count} ${s.count === 1 ? "deal" : "deals"}`;
          return (
            <Link
              key={s.stage}
              to="/pipeline"
              className={`st ${s.stage === "won" ? "won" : s.stage === "lost" ? "lost" : ""}`}
              data-testid={`stage-block-${s.stage}`}
              aria-label={`${STAGE_LABELS[s.stage]}: ${formatMoneyShort(s.value_pence)}, ${deals}${open ? "" : " closed in the last 12 months"}. Open the pipeline`}
              title={open ? undefined : `${deals} closed in the last 12 months`}
            >
              <div className="nm">{STAGE_LABELS[s.stage]}</div>
              <div className="v">{formatMoneyShort(s.value_pence)}</div>
              <div className="c">{open ? `${deals} · ${formatMoneyShort(s.expected_pence)} exp.` : deals}</div>
              {open && (
                <div className="bar">
                  <i style={{ width: `${Math.round((s.share ?? 0) * 100)}%` }} />
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
