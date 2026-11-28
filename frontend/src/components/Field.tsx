import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  children: ReactNode;
  className?: string;
}

/** A label, the control, and its error underneath with an icon, so colour isn't the only sign. */
export function Field({ label, htmlFor, required, error, children, className = "" }: Props) {
  return (
    <div className={`field ${className}`.trim()}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error && (
        <span className="field-error" id={`${htmlFor}-error`} role="alert">
          <TriangleAlert size={14} aria-hidden="true" />
          {error}
        </span>
      )}
    </div>
  );
}

/** aria props for an input inside a Field. */
export function fieldAria(id: string, error?: string, required?: boolean) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
    "aria-required": required || undefined,
  } as const;
}
