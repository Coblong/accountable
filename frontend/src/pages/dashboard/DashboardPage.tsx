import { Plus } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "../../api/queries";
import { Button } from "../../components/Button";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { Skeleton } from "../../components/Skeleton";
import { DealForm } from "../../forms/DealForm";
import { dashboardSubtitleDate } from "../../lib/dates";
import { HeadlineFigures } from "./HeadlineFigures";
import { RevenueChart } from "./RevenueChart";
import { StageBlocks } from "./StageBlocks";
import { ThisWeek } from "./ThisWeek";

/** DSH-1: the landing page. Every figure comes from one call (DSH-8). */
export function DashboardPage() {
  const dashboard = useDashboard();
  const [adding, setAdding] = useState(false);

  if (dashboard.isError) return <LoadError onRetry={() => dashboard.refetch()} />;

  const data = dashboard.data;
  return (
    <div className="dash">
      <div className="page dash-work">
        <PageHeader
          title="Dashboard"
          sub={
            data ? (
              <>
                {dashboardSubtitleDate(data.today)}. The <span className="accent">week</span> at a glance.
              </>
            ) : (
              <Skeleton width={280} height={18} />
            )
          }
          actions={
            <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding(true)}>
              Add deal
            </Button>
          }
        />
        {data ? (
          <>
            <HeadlineFigures headline={data.headline} />
            <RevenueChart months={data.revenue_by_month} />
            <StageBlocks stages={data.stages} />
          </>
        ) : (
          <div aria-busy="true" aria-label="Loading" style={{ display: "flex", flexDirection: "column", gap: 18, flex: 1 }}>
            <Skeleton height={104} />
            <Skeleton height={360} style={{ flex: 1 }} />
            <Skeleton height={130} />
          </div>
        )}
      </div>
      {data ? (
        <ThisWeek data={data} />
      ) : (
        <aside className="this-week" aria-busy="true" aria-label="Loading">
          <Skeleton width={140} height={24} />
          <Skeleton height={300} style={{ marginTop: 24 }} />
        </aside>
      )}
      <DealForm open={adding} onOpenChange={setAdding} />
    </div>
  );
}
