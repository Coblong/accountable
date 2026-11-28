import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Button } from "./Button";
import { Dialog, DialogClose } from "./Dialog";
import { Skeleton } from "./Skeleton";

interface Props<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** A cache key for the counts, so each record has its own. */
  impactKey: readonly unknown[];
  loadImpact: () => Promise<T>;
  describe: (impact: T) => ReactNode;
  onConfirm: () => Promise<unknown>;
}

/** Asks for the counts of linked records first, then says what will happen (DEL-1 to DEL-3). */
export function ConfirmDeleteDialog<T>({ open, onOpenChange, title, impactKey, loadImpact, describe, onConfirm }: Props<T>) {
  const [busy, setBusy] = useState(false);
  const impact = useQuery({ queryKey: ["impact", ...impactKey], queryFn: loadImpact, enabled: open, gcTime: 0, staleTime: 0 });

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // The caller shows the error.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} narrow>
      <div className="dialog-body impact" aria-live="polite">
        {impact.isPending ? (
          <Skeleton height={40} />
        ) : impact.isError ? (
          <p>Couldn't check what this would change. Close this and try again.</p>
        ) : (
          describe(impact.data)
        )}
      </div>
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button variant="destructive" onClick={confirm} disabled={busy || !impact.isSuccess}>
          Delete
        </Button>
      </div>
    </Dialog>
  );
}

/** "3 contacts", "1 deal", with the number in Agdasima. */
export function Count({ n, one, many }: { n: number; one: string; many: string }) {
  return (
    <>
      <span className="figure">{n}</span> {n === 1 ? one : many}
    </>
  );
}
