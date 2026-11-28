import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useDeals, useToday } from "../../api/queries";
import type { Deal } from "../../api/types";
import { Button } from "../../components/Button";
import { DataTable, type Column } from "../../components/DataTable";
import { DeleteDealDialog } from "../../components/DeleteDialogs";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { StagePill, Flag } from "../../components/Pill";
import { TableSkeleton } from "../../components/Skeleton";
import { DealForm } from "../../forms/DealForm";
import { formatDate, isLate } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { STAGES } from "../../lib/pipeline";

export function CloseDate({ deal, today }: { deal: Deal; today: string }) {
  if (!deal.close_date) return null;
  const late = isLate(deal, today);
  return (
    <span className="close-cell">
      <span className={`figure${late ? " late-text" : ""}`}>
        {late && <Flag>Late</Flag>}
        {formatDate(deal.close_date, today)}
      </span>
    </span>
  );
}

export function DealsPage() {
  const deals = useDeals();
  const today = useToday();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  const columns = useMemo<Column<Deal>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (d) => d.name,
        sort: "text",
        className: "name",
        cell: (d) => (
          <Link to={`/deals/${d.id}`} onClick={(e) => e.stopPropagation()} style={{ color: "inherit" }}>
            {d.name}
          </Link>
        ),
      },
      {
        id: "organisation",
        header: "Organisation",
        value: (d) => d.organization_name,
        sort: "text",
        cell: (d) =>
          d.organization_id ? (
            <Link to={`/organisations/${d.organization_id}`} onClick={(e) => e.stopPropagation()}>
              {d.organization_name}
            </Link>
          ) : null,
      },
      {
        id: "contact",
        header: "Contact",
        value: (d) => d.contact_name,
        sort: "text",
        cell: (d) =>
          d.contact_id ? (
            <Link to={`/contacts/${d.contact_id}`} onClick={(e) => e.stopPropagation()}>
              {d.contact_name}
            </Link>
          ) : null,
      },
      { id: "stage", header: "Stage", value: (d) => STAGES.indexOf(d.stage), sort: "number", searchable: false, cell: (d) => <StagePill stage={d.stage} /> },
      { id: "value", header: "Value", value: (d) => d.value_pence, sort: "number", align: "right", cell: (d) => <span className="figure">{formatMoney(d.value_pence)}</span> },
      { id: "probability", header: "Probability", value: (d) => d.probability, sort: "number", align: "right", cell: (d) => <span className="figure">{d.probability}%</span> },
      { id: "expected", header: "Expected", value: (d) => d.expected_pence, sort: "number", align: "right", cell: (d) => <span className="figure">{formatMoney(d.expected_pence)}</span> },
      { id: "close_date", header: "Close date", value: (d) => d.close_date, sort: "date", cell: (d) => (today ? <CloseDate deal={d} today={today} /> : null) },
    ],
    [today],
  );

  return (
    <div className="page">
      <PageHeader
        title="Deals"
        actions={
          <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding(true)}>
            Add deal
          </Button>
        }
      />
      {deals.isPending || !today ? (
        <TableSkeleton />
      ) : deals.isError ? (
        <LoadError onRetry={() => deals.refetch()} />
      ) : (
        <DataTable
          rows={deals.data}
          columns={columns}
          initialSort={{ id: "close_date" }}
          noun={{ one: "deal", many: "deals" }}
          searchLabel="Search deals"
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          empty={<EmptyState message="No deals yet." actionLabel="Add deal" onAction={() => setAdding(true)} />}
        />
      )}
      <DealForm open={adding} onOpenChange={setAdding} />
      {editing && <DealForm open onOpenChange={(open) => !open && setEditing(null)} deal={editing} />}
      <DeleteDealDialog record={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
