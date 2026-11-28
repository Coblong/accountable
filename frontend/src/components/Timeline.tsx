import * as Checkbox from "@radix-ui/react-checkbox";
import { ArrowRight, Check, FileText, Mail, Pencil, Phone, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useDeleteActivity, useUpdateActivity } from "../api/queries";
import type { Activity, Kind } from "../api/types";
import { ActivityEditForm } from "../forms/ActivityEditForm";
import { followUpState, formatDate, timelineDate } from "../lib/dates";
import { Button, IconButton } from "./Button";
import { Dialog, DialogClose } from "./Dialog";
import { Flag } from "./Pill";
import { useToast } from "./Toasts";

const KIND_LABEL: Record<Kind, string> = { note: "Note", call: "Call", email: "Email", stage_change: "Stage change" };

export function KindIcon({ kind }: { kind: Kind }) {
  const props = { size: 16, strokeWidth: 2, "aria-label": KIND_LABEL[kind], role: "img" } as const;
  if (kind === "call") return <Phone {...props} />;
  if (kind === "email") return <Mail {...props} />;
  if (kind === "stage_change") return <ArrowRight {...props} />;
  return <FileText {...props} />;
}

/** A follow-up's checkbox to mark it done or not done again (ACT-5). */
export function FollowUpCheck({ activity, label }: { activity: Activity; label: string }) {
  const update = useUpdateActivity();
  const toast = useToast();
  return (
    <Checkbox.Root
      className="check"
      checked={activity.follow_up_done}
      aria-label={label}
      disabled={update.isPending}
      onCheckedChange={(checked) =>
        update.mutate(
          { id: activity.id, input: { follow_up_done: checked === true } },
          { onError: () => toast("Couldn't update the follow-up. Try again.", { error: true }) },
        )
      }
    >
      <Checkbox.Indicator>
        <Check size={12} strokeWidth={3} aria-hidden="true" />
      </Checkbox.Indicator>
    </Checkbox.Root>
  );
}

interface Props {
  entries: Activity[];
  today: string;
  /** On a contact's timeline, show the deal each entry came from. */
  showDeal?: boolean;
}

/** Every activity on the record, newest first (ACT-2). */
export function Timeline({ entries, today, showDeal }: Props) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  return (
    <section className="panel" aria-labelledby="timeline-title">
      <h2 className="panel-title" id="timeline-title">
        Timeline
      </h2>
      {entries.length === 0 ? (
        <p className="muted">Nothing logged yet.</p>
      ) : (
        <ol className="timeline" aria-label="Timeline entries">
          {entries.map((a) => {
            const state = followUpState(a, today);
            return (
              <li key={a.id} data-testid="timeline-entry">
                <span className="kind-icon">
                  <KindIcon kind={a.kind} />
                </span>
                <div>
                  <div className="desc">{a.description}</div>
                  {showDeal && a.deal && (
                    <div className="meta">
                      <Link to={`/deals/${a.deal.id}`}>{a.deal.name}</Link>
                    </div>
                  )}
                  {a.follow_up_on && (
                    <div className={`follow-up${a.follow_up_done ? " done" : ""}`}>
                      <FollowUpCheck activity={a} label={`Mark follow-up "${a.description}" done`} />
                      <span>Follow up</span>
                      <span className={`figure${state === "overdue" ? " late-text" : ""}`}>
                        {state === "overdue" && <Flag>Overdue</Flag>}
                        {formatDate(a.follow_up_on, today)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="side">
                  <span className="date">{timelineDate(a.occurred_on, today)}</span>
                  {a.kind !== "stage_change" && (
                    <>
                      <IconButton label={`Edit "${a.description}"`} onClick={() => setEditing(a)}>
                        <Pencil size={15} aria-hidden="true" />
                      </IconButton>
                      <IconButton label={`Delete "${a.description}"`} onClick={() => setDeleting(a)}>
                        <Trash2 size={15} aria-hidden="true" />
                      </IconButton>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {editing && <ActivityEditForm open onOpenChange={(open) => !open && setEditing(null)} activity={editing} />}
      {deleting && <DeleteActivityDialog activity={deleting} onClose={() => setDeleting(null)} />}
    </section>
  );
}

function DeleteActivityDialog({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const remove = useDeleteActivity();
  const toast = useToast();
  const kind = KIND_LABEL[activity.kind].toLowerCase();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()} title={`Delete this ${kind}?`} narrow>
      <div className="dialog-body">
        <p>"{activity.description}" will be deleted. Nothing else changes.</p>
      </div>
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button
          variant="destructive"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(activity.id, {
              onSuccess: () => {
                toast(`The ${kind} was deleted`);
                onClose();
              },
              onError: () => toast(`Couldn't delete the ${kind}. Try again.`, { error: true }),
            })
          }
        >
          Delete
        </Button>
      </div>
    </Dialog>
  );
}
