import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useContacts, useMeta, useOrganizations, useSaveDeal } from "../api/queries";
import type { Deal, DealDetail, Stage } from "../api/types";
import { Button } from "../components/Button";
import { Dialog, DialogClose } from "../components/Dialog";
import { Field, fieldAria } from "../components/Field";
import { STAGE_LABELS } from "../components/Pill";
import { SearchSelect } from "../components/SearchSelect";
import { useToast } from "../components/Toasts";
import { parsePoundsToPence, penceToPoundsInput } from "../lib/money";
import { STAGES, USUAL_PROBABILITY } from "../lib/pipeline";
import { dealSchema, type DealFormValues } from "../lib/schemas";
import { applyServerErrors } from "./formHelpers";

export interface DealDefaults {
  stage?: Stage;
  organization_id?: number | null;
  contact_id?: number | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal;
  defaults?: DealDefaults;
  onSaved?: (deal: DealDetail) => void;
}

/** Adds and edits a deal (FRM-1). */
export function DealForm({ open, onOpenChange, deal, defaults, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={deal ? "Edit deal" : "Add deal"}>
      <DealFields
        deal={deal}
        defaults={defaults}
        onDone={(saved) => {
          onOpenChange(false);
          onSaved?.(saved);
        }}
      />
    </Dialog>
  );
}

export function DealFields({ deal, defaults, onDone }: { deal?: Deal; defaults?: DealDefaults; onDone: (d: DealDetail) => void }) {
  const save = useSaveDeal();
  const organizations = useOrganizations();
  const contacts = useContacts();
  const meta = useMeta();
  const toast = useToast();
  const usual = (stage: Stage) => meta.data?.stages.find((s) => s.key === stage)?.probability ?? USUAL_PROBABILITY[stage];
  const startStage = deal?.stage ?? defaults?.stage ?? "new";

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    getFieldState,
    formState: { errors, isSubmitting },
  } = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema),
    mode: "onTouched",
    defaultValues: {
      name: deal?.name ?? "",
      organization_id: deal ? deal.organization_id : (defaults?.organization_id ?? null),
      contact_id: deal ? deal.contact_id : (defaults?.contact_id ?? null),
      stage: startStage,
      value: deal ? penceToPoundsInput(deal.value_pence) : "",
      probability: String(deal?.probability ?? usual(startStage)),
      close_date: deal?.close_date ?? "",
    },
  });

  const stageField = register("stage", {
    onChange: (event) => {
      // Show the new stage's usual probability unless it's been set by hand (STG-2).
      if (!getFieldState("probability").isDirty) setValue("probability", String(usual(event.target.value as Stage)));
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        id: deal?.id,
        input: {
          name: values.name.trim(),
          organization_id: values.organization_id,
          contact_id: values.contact_id,
          stage: values.stage,
          value_pence: parsePoundsToPence(values.value)!,
          probability: Number(values.probability),
          close_date: values.close_date || null,
        },
      });
      toast(deal ? "Deal saved" : "Deal added");
      onDone(saved);
    } catch (error) {
      if (!applyServerErrors(error, setError, { value_pence: "value" })) toast("Couldn't save the deal. Try again.", { error: true });
    }
  });

  const orgOptions = (organizations.data ?? []).map((o) => ({ value: o.id, label: o.name }));
  const contactOptions = (contacts.data ?? []).map((c) => ({ value: c.id, label: c.name, hint: c.organization_name ?? undefined }));

  const chooseContact = (contactId: number | null, onChange: (v: number | null) => void) => {
    onChange(contactId);
    // FRM-3: a contact with an organisation fills in an empty organisation.
    const chosen = contacts.data?.find((c) => c.id === contactId);
    if (chosen?.organization_id && getValues("organization_id") === null) {
      setValue("organization_id", chosen.organization_id, { shouldDirty: true });
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="form-grid">
        <Field label="Name" htmlFor="deal-name" required error={errors.name?.message} className="span-2">
          <input className="input" autoComplete="off" {...fieldAria("deal-name", errors.name?.message, true)} {...register("name")} />
        </Field>
        <Field label="Organisation" htmlFor="deal-org" error={errors.organization_id?.message}>
          <Controller
            control={control}
            name="organization_id"
            render={({ field }) => (
              <SearchSelect
                id="deal-org"
                options={orgOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder="No organisation"
                emptyLabel="No organisation"
                invalid={Boolean(errors.organization_id)}
              />
            )}
          />
        </Field>
        <Field label="Main contact" htmlFor="deal-contact" error={errors.contact_id?.message}>
          <Controller
            control={control}
            name="contact_id"
            render={({ field }) => (
              <SearchSelect
                id="deal-contact"
                options={contactOptions}
                value={field.value}
                onChange={(v) => chooseContact(v, field.onChange)}
                placeholder="No contact"
                emptyLabel="No contact"
                invalid={Boolean(errors.contact_id)}
              />
            )}
          />
        </Field>
        <Field label="Stage" htmlFor="deal-stage" required error={errors.stage?.message}>
          <select className="input" {...fieldAria("deal-stage", errors.stage?.message, true)} {...stageField}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value (£)" htmlFor="deal-value" required error={errors.value?.message}>
          <input
            className="input"
            inputMode="decimal"
            autoComplete="off"
            placeholder="12,500"
            {...fieldAria("deal-value", errors.value?.message, true)}
            {...register("value")}
          />
        </Field>
        <Field label="Probability (%)" htmlFor="deal-probability" required error={errors.probability?.message}>
          <input
            className="input"
            inputMode="numeric"
            autoComplete="off"
            {...fieldAria("deal-probability", errors.probability?.message, true)}
            {...register("probability")}
          />
        </Field>
        <Field label="Close date" htmlFor="deal-close" error={errors.close_date?.message}>
          <input className="input" type="date" {...fieldAria("deal-close", errors.close_date?.message)} {...register("close_date")} />
        </Field>
      </div>
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {deal ? "Save" : "Add deal"}
        </Button>
      </div>
    </form>
  );
}
