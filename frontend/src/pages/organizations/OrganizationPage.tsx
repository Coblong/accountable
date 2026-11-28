import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { isNotFound } from "../../api/client";
import { useOrganization, useToday } from "../../api/queries";
import { Button } from "../../components/Button";
import { DeleteOrganizationDialog } from "../../components/DeleteDialogs";
import { LoadError, NotFound } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { StatusPill } from "../../components/Pill";
import { RecordSkeleton } from "../../components/Skeleton";
import { OrganizationForm } from "../../forms/OrganizationForm";
import { formatMoney } from "../../lib/money";
import { DealList, Detail } from "../RecordParts";
import { websiteLabel } from "./OrganizationsPage";

/** ORG-2: details and notes, its contacts and its deals. */
export function OrganizationPage() {
  const id = Number(useParams().id);
  const query = useOrganization(id);
  const today = useToday();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!Number.isInteger(id) || isNotFound(query.error)) return <NotFound what="organisation" to="/organisations" listLabel="organisations" />;
  if (query.isError) return <LoadError onRetry={() => query.refetch()} />;
  if (query.isPending || !today) return <RecordSkeleton />;
  const org = query.data;

  return (
    <div className="page">
      <PageHeader
        title={org.name}
        back={{ to: "/organisations", label: "Organisations" }}
        sub={
          <div className="page-actions" style={{ marginTop: 10 }}>
            <Button icon={<Pencil size={15} aria-hidden="true" />} onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button icon={<Trash2 size={15} aria-hidden="true" />} onClick={() => setDeleting(true)}>
              Delete
            </Button>
          </div>
        }
      />
      <div className="record">
        <div className="record-side">
          <section className="panel" aria-label="Details">
            <dl className="details">
              <Detail label="Website">
                {org.website && (
                  <a href={org.website} target="_blank" rel="noreferrer">
                    {websiteLabel(org.website)}
                  </a>
                )}
              </Detail>
              <Detail label="Industry">{org.industry}</Detail>
              <Detail label="Open value">
                <span className="figure">{formatMoney(org.open_value_pence)}</span>
              </Detail>
              <Detail label="Notes">{org.notes && <span className="notes">{org.notes}</span>}</Detail>
            </dl>
          </section>
        </div>
        <div className="record-main">
          <section className="panel" aria-labelledby="org-contacts">
            <h2 className="panel-title" id="org-contacts">
              Contacts <span className="figure muted">{org.contacts.length}</span>
            </h2>
            {org.contacts.length === 0 ? (
              <p className="muted">No contacts yet.</p>
            ) : (
              <ul className="mini-list">
                {org.contacts.map((c) => (
                  <li key={c.id}>
                    <div>
                      <Link to={`/contacts/${c.id}`} style={{ fontWeight: 700 }}>
                        {c.name}
                      </Link>
                      <div className="who">{[c.job_title, c.email].filter(Boolean).join(" · ")}</div>
                    </div>
                    <StatusPill status={c.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel" aria-labelledby="org-deals">
            <h2 className="panel-title" id="org-deals">
              Deals <span className="figure muted">{org.deals.length}</span>
            </h2>
            <DealList deals={org.deals} today={today} empty="No deals yet." who="contact" />
          </section>
        </div>
      </div>
      {editing && <OrganizationForm open onOpenChange={setEditing} organization={org} />}
      {deleting && <DeleteOrganizationDialog record={org} onClose={() => setDeleting(false)} onDeleted={() => navigate("/organisations")} />}
    </div>
  );
}
