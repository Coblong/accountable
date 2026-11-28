import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useContacts } from "../../api/queries";
import type { ContactRow, Status } from "../../api/types";
import { Button } from "../../components/Button";
import { DataTable, type Column } from "../../components/DataTable";
import { DeleteContactDialog } from "../../components/DeleteDialogs";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { STATUS_LABELS, StatusPill } from "../../components/Pill";
import { TableSkeleton } from "../../components/Skeleton";
import { ContactForm } from "../../forms/ContactForm";

const FILTERS: { key: Status | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "lead", label: "Lead" },
  { key: "qualified", label: "Qualified" },
  { key: "customer", label: "Customer" },
];

const STATUS_ORDER: Record<Status, number> = { lead: 0, qualified: 1, customer: 2 };

export function ContactsPage() {
  const contacts = useContacts();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const raw = params.get("status");
  const status: Status | null = raw && raw in STATUS_LABELS ? (raw as Status) : null;
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ContactRow | null>(null);
  const [deleting, setDeleting] = useState<ContactRow | null>(null);

  const columns = useMemo<Column<ContactRow>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (c) => c.name,
        sort: "text",
        className: "name",
        cell: (c) => (
          <Link to={`/contacts/${c.id}`} onClick={(e) => e.stopPropagation()} style={{ color: "inherit" }}>
            {c.name}
          </Link>
        ),
      },
      {
        id: "organisation",
        header: "Organisation",
        value: (c) => c.organization_name,
        sort: "text",
        cell: (c) =>
          c.organization_id ? (
            <Link to={`/organisations/${c.organization_id}`} onClick={(e) => e.stopPropagation()}>
              {c.organization_name}
            </Link>
          ) : null,
      },
      { id: "job_title", header: "Job title", value: (c) => c.job_title, sort: "text" },
      { id: "email", header: "Email", value: (c) => c.email, sort: "text" },
      { id: "phone", header: "Phone", value: (c) => c.phone, sort: "text" },
      {
        id: "status",
        header: "Status",
        value: (c) => STATUS_ORDER[c.status],
        sort: "number",
        searchable: false,
        cell: (c) => <StatusPill status={c.status} />,
      },
    ],
    [],
  );

  const rows = useMemo(() => (contacts.data ?? []).filter((c) => !status || c.status === status), [contacts.data, status]);

  const setStatus = (next: Status | "all") => {
    const updated = new URLSearchParams(params);
    if (next === "all") updated.delete("status");
    else updated.set("status", next);
    setParams(updated);
  };

  const filter = (
    <div className="seg" role="group" aria-label="Filter by status">
      {FILTERS.map((f) => (
        <button key={f.key} type="button" aria-pressed={(status ?? "all") === f.key} onClick={() => setStatus(f.key)}>
          {f.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="page">
      <PageHeader
        title="Contacts"
        actions={
          <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => setAdding(true)}>
            Add contact
          </Button>
        }
      />
      {contacts.isPending ? (
        <TableSkeleton />
      ) : contacts.isError ? (
        <LoadError onRetry={() => contacts.refetch()} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          initialSort={{ id: "name" }}
          noun={{ one: "contact", many: "contacts" }}
          searchLabel="Search contacts"
          toolbar={filter}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          empty={
            status ? (
              <EmptyState message={`No contacts with the ${STATUS_LABELS[status].toLowerCase()} status.`} />
            ) : (
              <EmptyState message="No contacts yet." actionLabel="Add contact" onAction={() => setAdding(true)} />
            )
          }
        />
      )}
      <ContactForm open={adding} onOpenChange={setAdding} />
      {editing && <ContactForm open onOpenChange={(open) => !open && setEditing(null)} contact={editing} />}
      <DeleteContactDialog record={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
