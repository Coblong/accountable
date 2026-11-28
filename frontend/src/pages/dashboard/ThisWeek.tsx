import * as Checkbox from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useUpdateActivity } from "../../api/queries";
import type { Activity, Dashboard } from "../../api/types";
import { Flag } from "../../components/Pill";
import { KindIcon } from "../../components/Timeline";
import { useToast } from "../../components/Toasts";
import { formatDate, timelineDate } from "../../lib/dates";

const RECENT_SHOWN = 6;

/** The record an activity belongs to, linked: "MVP build · Quillstone" or "Priya Nair". */
export function RecordRef({ activity }: { activity: Activity }) {
  const org = activity.organization ? ` · ${activity.organization.name}` : "";
  if (activity.deal) return <Link to={`/deals/${activity.deal.id}`}>{`${activity.deal.name}${org}`}</Link>;
  if (activity.contact) return <Link to={`/contacts/${activity.contact.id}`}>{`${activity.contact.name}${org}`}</Link>;
  return null;
}

/** DSH-6 and DSH-7: follow-ups due, then recent activity. */
export function ThisWeek({ data }: { data: Dashboard }) {
  const update = useUpdateActivity();
  const toast = useToast();
  // ACT-5: a follow-up marked done leaves the list straight away.
  const [hidden, setHidden] = useState<Set<number>>(new Set());

  const markDone = (activity: Activity) => {
    setHidden((current) => new Set(current).add(activity.id));
    update.mutate(
      { id: activity.id, input: { follow_up_done: true } },
      {
        onSuccess: () => toast("Follow-up done"),
        onError: () => {
          setHidden((current) => {
            const next = new Set(current);
            next.delete(activity.id);
            return next;
          });
          toast("Couldn't mark the follow-up done. Try again.", { error: true });
        },
      },
    );
  };

  const overdue = data.follow_ups.overdue.filter((a) => !hidden.has(a.id));
  const upcoming = data.follow_ups.upcoming.filter((a) => !hidden.has(a.id));

  const row = (a: Activity, isOverdue: boolean) => (
    <li className="fu" key={a.id} data-testid="follow-up">
      <Checkbox.Root className="check" checked={false} aria-label={`Mark "${a.description}" done`} onCheckedChange={() => markDone(a)}>
        <Checkbox.Indicator>
          <Check size={12} strokeWidth={3} aria-hidden="true" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <div>
        <div className="t">{a.description}</div>
        <div className="r">
          <RecordRef activity={a} />
        </div>
        <div className={`d${isOverdue ? " late" : ""}`}>
          {isOverdue && <Flag>Overdue</Flag>}
          {formatDate(a.follow_up_on, data.today)}
        </div>
      </div>
    </li>
  );

  return (
    <section className="panel this-week" aria-labelledby="this-week-title">
      <h2 id="this-week-title">This week</h2>

      {overdue.length === 0 && upcoming.length === 0 ? (
        <p className="nothing">Nothing due this week.</p>
      ) : (
        <>
          <section aria-labelledby="overdue-title" data-testid="overdue">
            <div className="grp">
              <h3 className="label late-text" id="overdue-title">
                Overdue
              </h3>
              <span className="count late-text" data-testid="overdue-count">
                {overdue.length}
              </span>
            </div>
            {overdue.length === 0 ? <p className="nothing">Nothing overdue.</p> : <ul>{overdue.map((a) => row(a, true))}</ul>}
          </section>
          <section aria-labelledby="upcoming-title" data-testid="upcoming">
            <div className="grp">
              <h3 className="label" id="upcoming-title">
                Next 7 days
              </h3>
              <span className="count" data-testid="upcoming-count">
                {upcoming.length}
              </span>
            </div>
            {upcoming.length === 0 ? <p className="nothing">Nothing in the next 7 days.</p> : <ul>{upcoming.map((a) => row(a, false))}</ul>}
          </section>
        </>
      )}

      <section aria-labelledby="recent-title" data-testid="recent-activity">
        <div className="grp" style={{ marginTop: 24 }}>
          <h3 className="label" id="recent-title">
            Recent activity
          </h3>
          <Link to="/activity" className="label" style={{ color: "var(--cyan-text)" }}>
            See all
          </Link>
        </div>
        {data.recent_activity.length === 0 ? (
          <p className="nothing">Nothing logged yet.</p>
        ) : (
          <ul>
            {data.recent_activity.slice(0, RECENT_SHOWN).map((a) => (
              <li className="act" key={a.id}>
                <KindIcon kind={a.kind} />
                <div>
                  <div className="t">{a.description}</div>
                  <div className="r">
                    <RecordRef activity={a} />
                  </div>
                </div>
                <span className="d">{timelineDate(a.occurred_on, data.today)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
