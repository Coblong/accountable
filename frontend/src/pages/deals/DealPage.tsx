import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { isNotFound } from "../../api/client";
import { useDeal, useToday } from "../../api/queries";
import { Button } from "../../components/Button";
import { DeleteDealDialog } from "../../components/DeleteDialogs";
import { LogActivityForm } from "../../components/LogActivityForm";
import { LoadError, NotFound } from "../../components/NotFound";
import { PageHeader } from "../../components/PageHeader";
import { StagePill, Flag } from "../../components/Pill";
import { RecordSkeleton } from "../../components/Skeleton";
import { Timeline } from "../../components/Timeline";
import { DealForm } from "../../forms/DealForm";
import { isLate } from "../../lib/dates";
import { formatMoney } from "../../lib/money";
import { Detail } from "../RecordParts";
import { CloseDate } from "./DealsPage";

/** DEA-3: details, organisation and main contact, and its timeline. */
export function DealPage() {
  const id = Number(useParams().id);
  const query = useDeal(id);
  const today = useToday();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!Number.isInteger(id) || isNotFound(query.error)) return <NotFound what="deal" to="/deals" listLabel="deals" />;
  if (query.isError) return <LoadError onRetry={() => query.refetch()} />;
  if (query.isPending || !today) return <RecordSkeleton />;
  const deal = query.data;
  const late = isLate(deal, today);

  return (
    <div className="page">
      <PageHeader
        title={deal.name}
        back={{ to: "/deals", label: "Deals" }}
        beside={
          <>
            <StagePill stage={deal.stage} />
            {late && <Flag alone>Late</Flag>}
          </>
        }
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
                {deal.organization && <Link to={`/organisations/${deal.organization.id}`}>{deal.organization.name}</Link>}
              </Detail>
              <Detail label="Main contact">{deal.contact && <Link to={`/contacts/${deal.contact.id}`}>{deal.contact.name}</Link>}</Detail>
              <Detail label="Value">
                <span className="figure">{formatMoney(deal.value_pence)}</span>
              </Detail>
              <Detail label="Probability">
                <span className="figure">{deal.probability}%</span>
              </Detail>
              <Detail label="Expected">
                <span className="figure">{formatMoney(deal.expected_pence)}</span>
              </Detail>
              <Detail label="Close date">{deal.close_date && <CloseDate deal={deal} today={today} />}</Detail>
            </dl>
          </section>
        </div>
        <div className="record-main">
          <LogActivityForm key={deal.id} today={today} target={{ deal_id: deal.id }} />
          <Timeline entries={deal.timeline} today={today} />
        </div>
      </div>
      {editing && <DealForm open onOpenChange={setEditing} deal={deal} />}
      {deleting && <DeleteDealDialog record={deal} onClose={() => setDeleting(false)} onDeleted={() => navigate("/deals")} />}
    </div>
  );
}
