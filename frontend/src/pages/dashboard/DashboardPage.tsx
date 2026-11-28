import { Plus } from "lucide-react";
import { useState } from "react";
import { useDashboard } from "../../api/queries";
import { Button } from "../../components/Button";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { Skeleton } from "../../components/Skeleton";
import { DealForm } from "../../forms/DealForm";
import { HeadlineFigures } from "./HeadlineFigures";
import { RevenueChart } from "./RevenueChart";
import { StageBars } from "./StageBars";
import { ThisWeek } from "./ThisWeek";

/** DSH-1: the landing page. Every figure comes from one call (DSH-8). */
export function DashboardPage() {
  const dashboard = useDashboard();
  const [adding, setAdding] = useState(false);

  if (dashboard.isError) return <LoadError onRetry={() => dashboard.refetch()} />;

  const data = dashboard.data;
  return (
    <div className="page dash">
      <PageHeader
        title="Dashboard"
        sub={
          <>
            The <span className="accent">week</span> at a glance
          </>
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
          <div className="dash-grid">
            <RevenueChart months={data.revenue_by_month} />
            <ThisWeek data={data} />
            <StageBars stages={data.stages} />
          </div>
        </>
      ) : (
        <div aria-busy="true" aria-label="Loading" style={{ display: "contents" }}>
          <Skeleton height={86} />
          <div className="dash-grid">
            <Skeleton className="chart-panel" height="auto" />
            <Skeleton className="this-week" height="auto" />
            <Skeleton className="stage-panel" height={230} />
          </div>
        </div>
      )}
      <DealForm open={adding} onOpenChange={setAdding} />
    </div>
  );
}
