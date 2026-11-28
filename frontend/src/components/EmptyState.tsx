import { Plus } from "lucide-react";
import { Button } from "./Button";

export function EmptyState({ message, actionLabel, onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="empty-state">
      <p>{message}</p>
      {actionLabel && onAction && (
        <Button variant="primary" icon={<Plus size={16} aria-hidden="true" />} onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
