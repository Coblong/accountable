import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { useOrganizations, useSaveContact } from "../api/queries";
import type { Contact, ContactRow } from "../api/types";
import { Button } from "../components/Button";
import { Dialog, DialogClose } from "../components/Dialog";
import { Field, fieldAria } from "../components/Field";
import { STATUS_LABELS } from "../components/Pill";
import { SearchSelect } from "../components/SearchSelect";
import { useToast } from "../components/Toasts";
import { blankToNull, contactSchema, type ContactFormValues } from "../lib/schemas";
import { applyServerErrors } from "./formHelpers";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: ContactRow;
  defaults?: { organization_id?: number | null };
  onSaved?: (contact: Contact) => void;
}

/** Adds and edits a contact (FRM-1). A new contact starts as a lead. */
export function ContactForm({ open, onOpenChange, contact, defaults, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={contact ? "Edit contact" : "Add contact"}>
      <ContactFields
        contact={contact}
        defaults={defaults}
        onDone={(saved) => {
          onOpenChange(false);
          onSaved?.(saved);
        }}
      />
    </Dialog>
  );
}

function ContactFields({ contact, defaults, onDone }: { contact?: ContactRow; defaults?: Props["defaults"]; onDone: (c: Contact) => void }) {
  const save = useSaveContact();
  const organizations = useOrganizations();
  const toast = useToast();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
    defaultValues: {
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      job_title: contact?.job_title ?? "",
      organization_id: contact ? contact.organization_id : (defaults?.organization_id ?? null),
      status: contact?.status ?? "lead",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        id: contact?.id,
        input: {
          name: values.name.trim(),
          email: blankToNull(values.email),
          phone: blankToNull(values.phone),
          job_title: blankToNull(values.job_title),
          organization_id: values.organization_id,
          status: values.status,
        },
      });
      toast(contact ? "Contact saved" : "Contact added");
      onDone(saved);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast("Couldn't save the contact. Try again.", { error: true });
    }
  });

  const orgOptions = (organizations.data ?? []).map((o) => ({ value: o.id, label: o.name }));

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="form-grid">
        <Field label="Name" htmlFor="contact-name" required error={errors.name?.message}>
          <input className="input" autoComplete="off" {...fieldAria("contact-name", errors.name?.message, true)} {...register("name")} />
        </Field>
        <Field label="Status" htmlFor="contact-status" required error={errors.status?.message}>
          <select className="input" {...fieldAria("contact-status", errors.status?.message, true)} {...register("status")}>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Email" htmlFor="contact-email" error={errors.email?.message}>
          <input className="input" type="email" autoComplete="off" {...fieldAria("contact-email", errors.email?.message)} {...register("email")} />
        </Field>
        <Field label="Phone" htmlFor="contact-phone" error={errors.phone?.message}>
          <input className="input" type="tel" autoComplete="off" {...fieldAria("contact-phone", errors.phone?.message)} {...register("phone")} />
        </Field>
        <Field label="Job title" htmlFor="contact-job" error={errors.job_title?.message}>
          <input className="input" {...fieldAria("contact-job", errors.job_title?.message)} {...register("job_title")} />
        </Field>
        <Field label="Organisation" htmlFor="contact-org" error={errors.organization_id?.message}>
          <Controller
            control={control}
            name="organization_id"
            render={({ field }) => (
              <SearchSelect
                id="contact-org"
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
      </div>
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {contact ? "Save" : "Add contact"}
        </Button>
      </div>
    </form>
  );
}
