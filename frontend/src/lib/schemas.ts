// Zod schemas for the forms, with the same rules as the backend's schemas.py.
// Form values are text; the forms turn them into API values when they're sent.

import { z } from "zod";
import { parsePoundsToPence } from "./money";

const requiredText = (max: number, what: string) =>
  z
    .string()
    .trim()
    .min(1, `Enter ${what}`)
    .max(max, `Use ${max.toLocaleString("en-GB")} characters or fewer`);

const optionalText = (max: number) => z.string().trim().max(max, `Use ${max.toLocaleString("en-GB")} characters or fewer`);

/** acme.io -> https://acme.io. Null when it isn't an http:// or https:// address. */
export function normaliseWebsite(text: string): string | null {
  let value = text.trim();
  if (!value) return null;
  if (!value.includes("://")) value = `https://${value}`;
  if (/\s/.test(value) || value.length > 500) return null;
  try {
    const url = new URL(value);
    const hostOk = url.hostname.includes(".") || url.hostname === "localhost";
    if ((url.protocol === "http:" || url.protocol === "https:") && hostOk) return value;
  } catch {
    // Not a URL.
  }
  return null;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const organizationSchema = z.object({
  name: requiredText(200, "a name"),
  website: z
    .string()
    .trim()
    .refine((v) => v === "" || normaliseWebsite(v) !== null, "Enter a web address such as https://example.com"),
  industry: optionalText(100),
  notes: optionalText(5000),
});
export type OrganizationFormValues = z.input<typeof organizationSchema>;

export const contactSchema = z.object({
  name: requiredText(200, "a name"),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || EMAIL.test(v), "Enter an email address such as name@example.com"),
  phone: optionalText(50),
  job_title: optionalText(100),
  organization_id: z.number().nullable(),
  status: z.enum(["lead", "qualified", "customer"]),
});
export type ContactFormValues = z.input<typeof contactSchema>;

export const dealSchema = z.object({
  name: requiredText(200, "a name"),
  organization_id: z.number().nullable(),
  contact_id: z.number().nullable(),
  stage: z.enum(["new", "qualified", "proposal", "negotiation", "won", "lost"]),
  value: z.string().superRefine((v, ctx) => {
    if (v.trim() === "") ctx.addIssue({ code: "custom", message: "Enter a value in pounds" });
    else if (parsePoundsToPence(v) === null)
      ctx.addIssue({ code: "custom", message: "Enter an amount in pounds, such as 12,500 or 12500.50" });
  }),
  probability: z.string().refine((v) => /^\d{1,3}$/.test(v.trim()) && Number(v) <= 100, "Use a number from 0 to 100"),
  close_date: z.string(),
});
export type DealFormValues = z.input<typeof dealSchema>;

export const activitySchema = z.object({
  kind: z.enum(["note", "call", "email"]),
  description: requiredText(5000, "a description"),
  occurred_on: z.string().min(1, "Enter a date"),
  follow_up_on: z.string(),
});
export type ActivityFormValues = z.input<typeof activitySchema>;

/** Blank text becomes null for the API. */
export const blankToNull = (value: string) => (value.trim() === "" ? null : value.trim());
