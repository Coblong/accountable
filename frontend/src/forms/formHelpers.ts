import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { ApiError } from "../api/client";

/**
 * Show the server's field errors under their fields (FRM-2). Returns false when the
 * error wasn't about fields, so the caller can show a toast instead.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  rename: Record<string, string> = {},
): boolean {
  if (!(error instanceof ApiError) || error.status !== 422) return false;
  const entries = Object.entries(error.fieldErrors);
  if (entries.length === 0) return false;
  // Focus only the first field. Moving focus on to the next would blur it, and a blur
  // re-runs the browser's checks, which would clear the server's message.
  entries.forEach(([field, message], i) => {
    setError((rename[field] ?? field) as Path<T>, { type: "server", message }, { shouldFocus: i === 0 });
  });
  return true;
}
