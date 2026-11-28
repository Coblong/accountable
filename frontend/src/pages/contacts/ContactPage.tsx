import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { isNotFound } from "../../api/client";
import { useContact, useToday } from "../../api/queries";
import { Button } from "../../components/Button";
import { DeleteContactDialog } from "../../components/DeleteDialogs";
import { LogActivityForm } from "../../components/LogActivityForm";
import { LoadError, NotFound } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { StatusPill } from "../../components/Pill";
import { RecordSkeleton } from "../../components/Skeleton";
import { Timeline } from "../../components/Timeline";
import { ContactForm } from "../../forms/ContactForm";
import { DealList, Detail } from "../RecordParts";

/** CON-3: details, organisation, the deals they're the main contact on, and their timeline. */
export function ContactPage() {
  const id = Number(useParams().id);
  const query = useContact(id);
  const today = useToday();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!Number.isInteger(id) || isNotFound(query.error)) return <NotFound what="contact" to="/contacts" listLabel="contacts" />;
  if (query.isError) return <LoadError onRetry={() => query.refetch()} />;
  if (query.isPending || !today) return <RecordSkeleton />;
  const contact = query.data;

  return (
    <div className="page">
      <PageHeader
        title={contact.name}
        back={{ to: "/contacts", label: "Contacts" }}
        beside={<StatusPill status={contact.status} />}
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
              <Detail label="Organisation">
                {contact.organization && <Link to={`/organisations/${contact.organization.id}`}>{contact.organization.name}</Link>}
              </Detail>
              <Detail label="Job title">{contact.job_title}</Detail>
              <Detail label="Email">{contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}</Detail>
              <Detail label="Phone">{contact.phone}</Detail>
            </dl>
          </section>
          <section className="panel" aria-labelledby="contact-deals">
            <h2 className="panel-title" id="contact-deals">
              Deals <span className="figure muted">{contact.deals.length}</span>
            </h2>
            <DealList deals={contact.deals} today={today} empty="Not the main contact on any deals." who="organisation" />
          </section>
        </div>
        <div className="record-main">
          <LogActivityForm key={contact.id} today={today} target={{ contact_id: contact.id }} />
          <Timeline entries={contact.timeline} today={today} showDeal />
        </div>
      </div>
      {editing && <ContactForm open onOpenChange={setEditing} contact={contact} />}
      {deleting && <DeleteContactDialog record={contact} onClose={() => setDeleting(false)} onDeleted={() => navigate("/contacts")} />}
    </div>
  );
}
