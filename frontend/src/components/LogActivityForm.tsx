import { zodResolver } from "@hookform/resolvers/zod";
import * as ToggleGroup from "@radix-ui/react-toggle-group";
import { Controller, useForm } from "react-hook-form";
import { useLogActivity } from "../api/queries";
import type { UserKind } from "../api/types";
import { applyServerErrors } from "../forms/formHelpers";
import { activitySchema, type ActivityFormValues } from "../lib/schemas";
import { Button } from "./Button";
import { Field, fieldAria } from "./Field";
import { useToast } from "./Toasts";

const KINDS: { key: UserKind; label: string }[] = [
  { key: "note", label: "Note" },
  { key: "call", label: "Call" },
  { key: "email", label: "Email" },
];

export function KindToggle({ value, onChange }: { value: UserKind; onChange: (kind: UserKind) => void }) {
  return (
    <ToggleGroup.Root
      type="single"
      className="seg"
      aria-label="Type of activity"
      value={value}
      onValueChange={(next) => next && onChange(next as UserKind)}
    >
      {KINDS.map((k) => (
        <ToggleGroup.Item key={k.key} value={k.key}>
          {k.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

interface Props {
  today: string;
  /** From a contact's page, the contact. From a deal's page, the deal (ACT-1). */
  target: { contact_id: number } | { deal_id: number };
}

/** Log a note, call or email, with an optional follow-up date. */
export function LogActivityForm({ today, target }: Props) {
  const log = useLogActivity();
  const toast = useToast();
  const defaults: ActivityFormValues = { kind: "note", description: "", occurred_on: today, follow_up_on: "" };
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues>({ resolver: zodResolver(activitySchema), mode: "onTouched", defaultValues: defaults });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await log.mutateAsync({
        ...target,
        kind: values.kind,
        description: values.description.trim(),
        occurred_on: values.occurred_on,
        follow_up_on: values.follow_up_on || null,
      });
      toast("Activity logged");
      reset({ ...defaults, kind: values.kind });
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast("Couldn't log the activity. Try again.", { error: true });
    }
  });

  return (
    <section className="panel" aria-labelledby="log-title">
      <h2 className="panel-title" id="log-title">
        Log activity
      </h2>
      <form className="log-form" onSubmit={onSubmit} noValidate>
        <Controller control={control} name="kind" render={({ field }) => <KindToggle value={field.value} onChange={field.onChange} />} />
        <Field label="Description" htmlFor="log-description" required error={errors.description?.message}>
          <textarea
            className="textarea"
            rows={2}
            placeholder="What happened?"
            {...fieldAria("log-description", errors.description?.message, true)}
            {...register("description")}
          />
        </Field>
        <div className="log-row">
          <Field label="Date" htmlFor="log-date" required error={errors.occurred_on?.message}>
            <input className="input" type="date" {...fieldAria("log-date", errors.occurred_on?.message, true)} {...register("occurred_on")} />
          </Field>
          <Field label="Follow-up date" htmlFor="log-follow" error={errors.follow_up_on?.message}>
            <input className="input" type="date" {...fieldAria("log-follow", errors.follow_up_on?.message)} {...register("follow_up_on")} />
          </Field>
          <Button type="submit" variant="primary" disabled={isSubmitting} style={{ height: 40 }}>
            Log
          </Button>
        </div>
      </form>
    </section>
  );
}
