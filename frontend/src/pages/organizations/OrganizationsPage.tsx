import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useOrganizations } from "../../api/queries";
import type { OrganizationRow } from "../../api/types";
import { Button } from "../../components/Button";
import { DataTable, type Column } from "../../components/DataTable";
import { DeleteOrganizationDialog } from "../../components/DeleteDialogs";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { TableSkeleton } from "../../components/Skeleton";
import { OrganizationForm } from "../../forms/OrganizationForm";
import { formatMoney } from "../../lib/money";

export function websiteLabel(url: string) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export function OrganizationsPage() {
  const organizations = useOrganizations();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<OrganizationRow | null>(null);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);

  const columns = useMemo<Column<OrganizationRow>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (o) => o.name,
        sort: "text",
        className: "name",
        cell: (o) => (
          <Link to={`/organisations/${o.id}`} onClick={(e) => e.stopPropagation()} style={{ color: "inherit" }}>
            {o.name}
          </Link>
        ),
      },
      { id: "industry", header: "Industry", value: (o) => o.industry, sort: "text" },
      {
        id: "website",
        header: "Website",
        value: (o) => (o.website ? websiteLabel(o.website) : null),
        sort: "text",
        cell: (o) =>
          o.website ? (
            <a href={o.website} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
              {websiteLabel(o.website)}
            </a>
          ) : null,
      },
      { id: "contacts", header: "Contacts", value: (o) => o.contact_count, sort: "number", align: "right", cell: (o) => <span className="figure">{o.contact_count}</span> },
      { id: "open_deals", header: "Open deals", value: (o) => o.open_deal_count, sort: "number", align: "right", cell: (o) => <span className="figure">{o.open_deal_count}</span> },
      {
        id: "open_value",
        header: "Open value",
        value: (o) => o.open_value_pence,
        sort: "number",
        align: "right",
        cell: (o) => <span className="figure">{formatMoney(o.open_value_pence)}</span>,
      },
    ],
    [],
  );

  const add = (
    <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding(true)}>
      Add organisation
    </Button>
  );

  return (
    <div className="page">
      <PageHeader title="Organisations" actions={add} />
      {organizations.isPending ? (
        <TableSkeleton />
      ) : organizations.isError ? (
        <LoadError onRetry={() => organizations.refetch()} />
      ) : (
        <DataTable
          rows={organizations.data}
          columns={columns}
          initialSort={{ id: "name" }}
          noun={{ one: "organisation", many: "organisations" }}
          searchLabel="Search organisations"
          onOpen={(o) => navigate(`/organisations/${o.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          empty={<EmptyState message="No organisations yet." actionLabel="Add organisation" onAction={() => setAdding(true)} />}
        />
      )}
      <OrganizationForm open={adding} onOpenChange={setAdding} />
      {editing && <OrganizationForm open onOpenChange={(open) => !open && setEditing(null)} organization={editing} />}
      <DeleteOrganizationDialog record={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
