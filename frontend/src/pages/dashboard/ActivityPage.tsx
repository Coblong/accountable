import { useDashboard } from "../../api/queries";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { Skeleton } from "../../components/Skeleton";
import { KindIcon } from "../../components/Timeline";
import { timelineDate } from "../../lib/dates";
import { RecordRef } from "./ThisWeek";

/** DSH-6 "See all": the 50 newest activities of every kind. */
export function ActivityPage() {
  const dashboard = useDashboard();
  if (dashboard.isError) return <LoadError onRetry={() => dashboard.refetch()} />;
  const data = dashboard.data;

  return (
    <div className="page">
      <PageHeader title="Recent activity" back={{ to: "/", label: "Dashboard" }} sub="The 50 newest notes, calls, emails and stage changes." />
      <section className="panel" aria-label="Recent activity">
        {!data ? (
          <Skeleton height={400} />
        ) : data.recent_activity.length === 0 ? (
          <p className="muted">Nothing logged yet.</p>
        ) : (
          <ol className="activity-list">
            {data.recent_activity.map((a) => (
              <li key={a.id} data-testid="activity-row">
                <KindIcon kind={a.kind} />
                <div>
                  <div style={{ fontWeight: 700 }}>{a.description}</div>
                  <div style={{ fontSize: 12 }}>
                    <RecordRef activity={a} />
                  </div>
                </div>
                <span className="figure muted">{timelineDate(a.occurred_on, data.today)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
