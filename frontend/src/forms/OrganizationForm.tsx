import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useSaveOrganization } from "../api/queries";
import type { Organization, OrganizationRow } from "../api/types";
import { Button } from "../components/Button";
import { Dialog, DialogClose } from "../components/Dialog";
import { Field, fieldAria } from "../components/Field";
import { useToast } from "../components/Toasts";
import { blankToNull, normaliseWebsite, organizationSchema, type OrganizationFormValues } from "../lib/schemas";
import { applyServerErrors } from "./formHelpers";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: OrganizationRow;
  onSaved?: (organization: Organization) => void;
}

/** Adds and edits an organisation (FRM-1). */
export function OrganizationForm({ open, onOpenChange, organization, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={organization ? "Edit organisation" : "Add organisation"}>
      <OrganizationFields organization={organization} onDone={(saved) => {
        onOpenChange(false);
        onSaved?.(saved);
      }} />
    </Dialog>
  );
}

function OrganizationFields({ organization, onDone }: { organization?: OrganizationRow; onDone: (o: Organization) => void }) {
  const save = useSaveOrganization();
  const toast = useToast();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    mode: "onTouched",
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = await save.mutateAsync({
        id: organization?.id,
        input: {
          name: values.name.trim(),
          website: values.website.trim() ? normaliseWebsite(values.website) : null,
          industry: blankToNull(values.industry),
          notes: blankToNull(values.notes),
        },
      });
      toast(organization ? "Organisation saved" : "Organisation added");
      onDone(saved);
    } catch (error) {
      if (!applyServerErrors(error, setError)) toast("Couldn't save the organisation. Try again.", { error: true });
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="form-grid">
        <Field label="Name" htmlFor="org-name" required error={errors.name?.message} className="span-2">
          <input className="input" autoComplete="off" {...fieldAria("org-name", errors.name?.message, true)} {...register("name")} />
        </Field>
        <Field label="Website" htmlFor="org-website" error={errors.website?.message}>
          <input className="input" placeholder="example.com" {...fieldAria("org-website", errors.website?.message)} {...register("website")} />
        </Field>
        <Field label="Industry" htmlFor="org-industry" error={errors.industry?.message}>
          <input className="input" {...fieldAria("org-industry", errors.industry?.message)} {...register("industry")} />
        </Field>
        <Field label="Notes" htmlFor="org-notes" error={errors.notes?.message} className="span-2">
          <textarea className="textarea" rows={4} {...fieldAria("org-notes", errors.notes?.message)} {...register("notes")} />
        </Field>
      </div>
      <div className="dialog-actions">
        <DialogClose asChild>
          <Button>Cancel</Button>
        </DialogClose>
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {organization ? "Save" : "Add organisation"}
        </Button>
      </div>
    </form>
  );
}
