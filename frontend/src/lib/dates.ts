// Dates are "YYYY-MM-DD" strings with no time zone. Today comes from the backend.

import { addDays as addDaysToDate, differenceInCalendarDays, format, parseISO } from "date-fns";

const OPEN = new Set(["new", "qualified", "proposal", "negotiation"]);

/** 27 Nov in the current year, 27 Nov 2025 otherwise. */
export function formatDate(iso: string | null, today: string): string {
  if (!iso) return "";
  const date = parseISO(iso);
  return iso.slice(0, 4) === today.slice(0, 4) ? format(date, "d MMM") : format(date, "d MMM yyyy");
}

/** 27 Nov 2026, always with the year. */
export function formatLongDate(iso: string | null): string {
  return iso ? format(parseISO(iso), "d MMM yyyy") : "";
}

/** "Today", "Yesterday", or the date. */
export function timelineDate(iso: string, today: string): string {
  const days = differenceInCalendarDays(parseISO(today), parseISO(iso));
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return formatDate(iso, today);
}

/** STG-7: an open deal with a close date before today. */
export function isLate(deal: { stage: string; close_date: string | null }, today: string): boolean {
  return OPEN.has(deal.stage) && deal.close_date !== null && deal.close_date < today;
}

export type FollowUpState = "overdue" | "upcoming" | "later" | null;

/** ACT-4 */
export function followUpState(activity: { follow_up_on: string | null; follow_up_done: boolean }, today: string): FollowUpState {
  if (!activity.follow_up_on || activity.follow_up_done) return null;
  if (activity.follow_up_on < today) return "overdue";
  if (activity.follow_up_on <= addDays(today, 7)) return "upcoming";
  return "later";
}

export function addDays(iso: string, days: number): string {
  return format(addDaysToDate(parseISO(iso), days), "yyyy-MM-dd");
}

export function inMonthOf(iso: string | null, today: string): boolean {
  return iso !== null && iso.slice(0, 7) === today.slice(0, 7);
}

/** "Fri 27 Nov 2026", for the sidebar */
export function sidebarDate(today: string): string {
  return format(parseISO(today), "EEE d MMM yyyy");
}

/** "Dec" from "2025-12" */
export function monthLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMM");
}

/** "December 2025" from "2025-12" */
export function monthLongLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMMM yyyy");
}
