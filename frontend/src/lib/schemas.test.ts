// The same cases as the backend's test_validation.py, so a form shows the error before it's sent.
import { describe, expect, it } from "vitest";
import {
  activitySchema,
  contactSchema,
  dealSchema,
  normaliseWebsite,
  organizationSchema,
  type DealFormValues,
} from "./schemas";

function fieldErrors(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  const errors: Record<string, string> = {};
  for (const issue of result.error?.issues ?? []) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

const org = (over: Record<string, string> = {}) => ({ name: "Lumen Labs", website: "", industry: "", notes: "", ...over });
const contact = (over: Record<string, unknown> = {}) => ({
  name: "Ada",
  email: "",
  phone: "",
  job_title: "",
  organization_id: null,
  status: "lead",
  ...over,
});
const deal = (over: Partial<DealFormValues> = {}): DealFormValues => ({
  name: "MVP build",
  organization_id: null,
  contact_id: null,
  stage: "new",
  value: "12,500",
  probability: "10",
  close_date: "",
  ...over,
});

describe("names", () => {
  it("refuses an empty name or one of only spaces", () => {
    expect(fieldErrors(organizationSchema.safeParse(org({ name: "" }))).name).toBe("Enter a name");
    expect(fieldErrors(organizationSchema.safeParse(org({ name: "   " }))).name).toBe("Enter a name");
    expect(fieldErrors(contactSchema.safeParse(contact({ name: " " }))).name).toBe("Enter a name");
    expect(fieldErrors(dealSchema.safeParse(deal({ name: "" }))).name).toBe("Enter a name");
  });

  it("refuses names over 200 characters", () => {
    expect(fieldErrors(organizationSchema.safeParse(org({ name: "x".repeat(201) }))).name).toBe("Use 200 characters or fewer");
    expect(organizationSchema.safeParse(org({ name: "x".repeat(200) })).success).toBe(true);
  });
});

describe("websites", () => {
  it("adds https:// and refuses other schemes", () => {
    expect(normaliseWebsite("acme.io")).toBe("https://acme.io");
    expect(normaliseWebsite("http://acme.io/x")).toBe("http://acme.io/x");
    expect(normaliseWebsite("ftp://x")).toBeNull();
    expect(normaliseWebsite("not a site")).toBeNull();
    expect(fieldErrors(organizationSchema.safeParse(org({ website: "ftp://x" }))).website).toBeTruthy();
    expect(organizationSchema.safeParse(org({ website: "acme.io" })).success).toBe(true);
  });
});

describe("emails", () => {
  it("refuses an invalid email", () => {
    expect(fieldErrors(contactSchema.safeParse(contact({ email: "ada@" }))).email).toBeTruthy();
    expect(contactSchema.safeParse(contact({ email: "ada@example.com" })).success).toBe(true);
    expect(contactSchema.safeParse(contact({ email: "" })).success).toBe(true);
  });
});

describe("deals", () => {
  it("refuses a negative value and a probability over 100", () => {
    expect(fieldErrors(dealSchema.safeParse(deal({ value: "-1" }))).value).toBeTruthy();
    expect(fieldErrors(dealSchema.safeParse(deal({ value: "abc" }))).value).toBeTruthy();
    expect(fieldErrors(dealSchema.safeParse(deal({ value: "" }))).value).toBe("Enter a value in pounds");
    expect(fieldErrors(dealSchema.safeParse(deal({ probability: "101" }))).probability).toBe("Use a number from 0 to 100");
    expect(fieldErrors(dealSchema.safeParse(deal({ probability: "5.5" }))).probability).toBeTruthy();
    expect(dealSchema.safeParse(deal()).success).toBe(true);
  });
});

describe("activities", () => {
  it("needs a description and a date", () => {
    const base = { kind: "note", description: "Call went well", occurred_on: "2026-11-27", follow_up_on: "" };
    expect(activitySchema.safeParse(base).success).toBe(true);
    expect(fieldErrors(activitySchema.safeParse({ ...base, description: " " })).description).toBe("Enter a description");
    expect(fieldErrors(activitySchema.safeParse({ ...base, occurred_on: "" })).occurred_on).toBe("Enter a date");
    expect(fieldErrors(activitySchema.safeParse({ ...base, description: "x".repeat(5001) })).description).toBe(
      "Use 5,000 characters or fewer",
    );
  });
});
