import { useMemo, useState } from "react";
import { useDeals, useMeta } from "../../api/queries";
import type { Stage } from "../../api/types";
import { LoadError } from "../../components/NotFound";
import { Skeleton } from "../../components/Skeleton";
import { DealForm } from "../../forms/DealForm";
import { formatMoney } from "../../lib/money";
import { boardTotals, STAGES, USUAL_PROBABILITY, type BoardFilter } from "../../lib/pipeline";
import { Board } from "./Board";
import { BoardToolbar } from "./BoardToolbar";

export function PipelinePage() {
  const deals = useDeals();
  const meta = useMeta();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<BoardFilter>("all");
  const [adding, setAdding] = useState<Stage | null>(null);

  const usual = useMemo(
    () => Object.fromEntries(STAGES.map((s) => [s, meta.data?.stages.find((x) => x.key === s)?.probability ?? USUAL_PROBABILITY[s]])) as Record<Stage, number>,
    [meta.data],
  );
  const totals = useMemo(() => boardTotals(deals.data ?? []), [deals.data]);

  if (deals.isError) return <LoadError onRetry={() => deals.refetch()} />;
  const today = meta.data?.today;

  return (
    <div className="page page-full">
      <div className="page-head pipeline-head">
        <div>
          <h1>Pipeline</h1>
          <div className="sub pipeline-sub" aria-label="Open deals">
            {deals.data ? (
              <>
                <span className="figure" data-testid="board-value">
                  {formatMoney(totals.value)}
                </span>{" "}
                open · <span className="figure" data-testid="board-expected">
                  {formatMoney(totals.expected)}
                </span>{" "}
                expected · {totals.count} {totals.count === 1 ? "deal" : "deals"}
              </>
            ) : (
              <Skeleton width={320} height={18} />
            )}
          </div>
        </div>
        <BoardToolbar search={search} onSearch={setSearch} filter={filter} onFilter={setFilter} onAdd={() => setAdding("new")} />
      </div>
      {deals.data && today ? (
        <Board deals={deals.data} today={today} usual={usual} search={search} filter={filter} onAdd={setAdding} />
      ) : (
        <div className="board" aria-busy="true" aria-label="Loading">
          {STAGES.map((s) => (
            <Skeleton key={s} height="100%" />
          ))}
        </div>
      )}
      {adding && <DealForm open onOpenChange={(open) => !open && setAdding(null)} defaults={{ stage: adding }} />}
    </div>
  );
}
