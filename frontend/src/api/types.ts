// Shapes returned by the backend's JSON API.

export type Stage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type Status = "lead" | "qualified" | "customer";
export type Kind = "note" | "call" | "email" | "stage_change";
export type UserKind = Exclude<Kind, "stage_change">;

export interface Ref {
  id: number;
  name: string;
}

export interface StageInfo {
  key: Stage;
  label: string;
  probability: number;
  open: boolean;
}

export interface Meta {
  stages: StageInfo[];
  statuses: { key: Status; label: string }[];
  kinds: { key: Kind; label: string }[];
  today: string;
}

export interface OrganizationRow {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_value_pence: number;
  created_at: string;
  updated_at: string;
}

export interface Organization extends OrganizationRow {
  contacts: ContactRow[];
  deals: Deal[];
}

export interface ContactRow {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: Status;
  created_at: string;
  updated_at: string;
}

export interface Contact extends ContactRow {
  organization: Ref | null;
  deals: Deal[];
  timeline: Activity[];
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value_pence: number;
  probability: number;
  close_date: string | null;
  position: number;
  expected_pence: number;
  late: boolean;
  created_at: string;
  updated_at: string;
}

export interface DealDetail extends Deal {
  organization: Ref | null;
  contact: Ref | null;
  timeline: Activity[];
}

export interface Activity {
  id: number;
  kind: Kind;
  description: string;
  occurred_on: string;
  follow_up_on: string | null;
  follow_up_done: boolean;
  created_at: string;
  contact: Ref | null;
  deal: Ref | null;
  organization: Ref | null;
}

export interface Dashboard {
  today: string;
  headline: {
    open_value_pence: number;
    open_count: number;
    late_count: number;
    expected_pence: number;
    won_this_month_pence: number;
    won_12m_pence: number;
    win_rate: number | null;
  };
  revenue_by_month: { month: string; revenue_pence: number; deals_won: number; average_pence: number }[];
  stages: { stage: Stage; count: number; value_pence: number; expected_pence: number; share: number | null }[];
  follow_ups: { overdue: Activity[]; upcoming: Activity[] };
  recent_activity: Activity[];
}

export interface OrganizationImpact {
  name: string;
  contacts: number;
  deals: number;
}

export interface ContactImpact {
  name: string;
  activities: number;
  deal_activities_kept: number;
  deals: number;
}

export interface DealImpact {
  name: string;
  activities: number;
}

export interface OrganizationInput {
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
}

export interface ContactInput {
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: Status;
}

export interface DealInput {
  name: string;
  organization_id: number | null;
  contact_id: number | null;
  stage: Stage;
  value_pence: number;
  probability: number;
  close_date: string | null;
}

export interface ActivityInput {
  kind: UserKind;
  description: string;
  occurred_on: string;
  follow_up_on: string | null;
  follow_up_done?: boolean;
  contact_id?: number | null;
  deal_id?: number | null;
}
