import { fetchImpact, useDeleteContact, useDeleteDeal, useDeleteOrganization } from "../api/queries";
import { ConfirmDeleteDialog, Count } from "./ConfirmDeleteDialog";
import { useToast } from "./Toasts";

interface Props {
  record: { id: number; name: string } | null;
  onClose: () => void;
  onDeleted?: () => void;
}

/** DEL-1: contacts and deals are kept, with no organisation. */
export function DeleteOrganizationDialog({ record, onClose, onDeleted }: Props) {
  const remove = useDeleteOrganization();
  const toast = useToast();
  if (!record) return null;
  return (
    <ConfirmDeleteDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${record.name}?`}
      impactKey={["organization", record.id]}
      loadImpact={() => fetchImpact.organization(record.id)}
      describe={(impact) =>
        impact.contacts + impact.deals === 0 ? (
          <p>It has no contacts or deals.</p>
        ) : (
          <p>
            Its <Count n={impact.contacts} one="contact" many="contacts" /> and <Count n={impact.deals} one="deal" many="deals" /> will
            be kept, with no organisation.
          </p>
        )
      }
      onConfirm={async () => {
        try {
          await remove.mutateAsync(record.id);
          toast(`${record.name} was deleted`);
          onDeleted?.();
        } catch (error) {
          toast("Couldn't delete the organisation. Try again.", { error: true });
          throw error;
        }
      }}
    />
  );
}

/** DEL-2: their own activities go; activities on deals stay on the deals; their deals lose their main contact. */
export function DeleteContactDialog({ record, onClose, onDeleted }: Props) {
  const remove = useDeleteContact();
  const toast = useToast();
  if (!record) return null;
  return (
    <ConfirmDeleteDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${record.name}?`}
      impactKey={["contact", record.id]}
      loadImpact={() => fetchImpact.contact(record.id)}
      describe={(impact) => (
        <>
          <p>
            <Count n={impact.activities} one="activity" many="activities" /> logged only on {record.name} will be deleted.
          </p>
          <p>
            <Count n={impact.deals} one="deal" many="deals" /> {impact.deals === 1 ? "has" : "have"} {record.name} as the main
            contact and will be left with no main contact.
          </p>
          {impact.deal_activities_kept > 0 && (
            <p>
              <Count n={impact.deal_activities_kept} one="activity" many="activities" /> on their deals will stay on the deals.
            </p>
          )}
        </>
      )}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(record.id);
          toast(`${record.name} was deleted`);
          onDeleted?.();
        } catch (error) {
          toast("Couldn't delete the contact. Try again.", { error: true });
          throw error;
        }
      }}
    />
  );
}

/** DEL-3: all its activities go, including stage changes. */
export function DeleteDealDialog({ record, onClose, onDeleted }: Props) {
  const remove = useDeleteDeal();
  const toast = useToast();
  if (!record) return null;
  return (
    <ConfirmDeleteDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`Delete ${record.name}?`}
      impactKey={["deal", record.id]}
      loadImpact={() => fetchImpact.deal(record.id)}
      describe={(impact) => (
        <p>
          Its <Count n={impact.activities} one="activity" many="activities" /> will be deleted too, including stage changes, from
          every timeline.
        </p>
      )}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(record.id);
          toast(`${record.name} was deleted`);
          onDeleted?.();
        } catch (error) {
          toast("Couldn't delete the deal. Try again.", { error: true });
          throw error;
        }
      }}
    />
  );
}
