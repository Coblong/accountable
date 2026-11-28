import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { useUpdateActivity } from "../api/queries";
import type { Activity, UserKind } from "../api/types";
import { Button } from "../components/Button";
import { Dialog, DialogClose } from "../components/Dialog";
import { Field, fieldAria } from "../components/Field";
import { KindToggle } from "../components/LogActivityForm";
import { useToast } from "../components/Toasts";
import { activitySchema, type ActivityFormValues } from "../lib/schemas";
import { applyServerErrors } from "./formHelpers";

const editSchema = activitySchema.extend({ done: z.boolean() });

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity: Activity;
}

/** ACT-3: type, description, date, follow-up date and done can change; the links can't. */
export function ActivityEditForm({ open, onOpenChange, activity }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Edit activity">
      <ActivityFields activity={activity} onDone={() => onOpenChange(false)} />
    </Dialog>
  );
}

function ActivityFields({ activity, onDone }: { activity: Activity; onDone: () => void }) {
  const update = useUpdateActivity();
  const toast = useToast();
  const {
    register,
    control,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ActivityFormValues & { done: boolean }>({
    resolver: zodResolver(editSchema),
    mode: "onTouched",
    defaultValues: {
      kind: activity.kind as UserKind,
      description: activity.description,
      occurred_on: activity.occurred_on,
      follow_up_on: activity.follow_up_on ?? "",
      done: activity.follow_up_done,
    },
  });
  const followUp = watch("follow_up_on");

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync({
        id: activity.id,
        input: {
          kind: values.kind,
          description: values.description.trim(),
          occurred_on: values.occurred_on,
          follow_up_on: values.follow_up_on || null,
          follow_up_done: values.follow_up_on ? values.done : false,
        },
      });
      toast("Activity saved");
      onDone();
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast("Couldn't save the activity. Try again.", { error: true });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="log-form">
      <Controller control={control} name="kind" render={({ field }) => <KindToggle value={field.value} onChange={field.onChange} />} />
      <Field label="Description" htmlFor="edit-description" required error={errors.description?.message}>
        <textarea className="textarea" rows={3} {...fieldAria("edit-description", errors.description?.message, true)} {...register("description")} />
      </Field>
      <div className="form-grid">
        <Field label="Date" htmlFor="edit-date" required error={errors.occurred_on?.message}>
          <input className="input" type="date" {...fieldAria("edit-date", errors.occurred_on?.message, true)} {...register("occurred_on")} />
        </Field>
        <Field label="Follow-up date" htmlFor="edit-follow" error={errors.follow_up_on?.message}>
          <input className="input" type="date" {...fieldAria("edit-follow", errors.follow_up_on?.message)} {...register("follow_up_on")} />
        </Field>
      </div>
      {followUp && (
        <label className="follow-up">
          <input type="checkbox" {...register("done")} />
          Follow-up done
        </label>
      )}
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          Save
        </Button>
      </div>
    </form>
  );
}
