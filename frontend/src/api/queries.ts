// TanStack Query hooks for every read, and mutations that refresh what they change.

import { QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, api } from "./client";
import type {
  Activity,
  ActivityInput,
  Contact,
  ContactImpact,
  ContactInput,
  ContactRow,
  Dashboard,
  Deal,
  DealDetail,
  DealImpact,
  DealInput,
  Meta,
  Organization,
  OrganizationImpact,
  OrganizationInput,
  OrganizationRow,
  Stage,
} from "./types";

export function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
      mutations: { retry: false },
    },
  });
}

export const keys = {
  meta: ["meta"] as const,
  organizations: ["organizations"] as const,
  organization: (id: number) => ["organization", id] as const,
  contacts: ["contacts"] as const,
  contact: (id: number) => ["contact", id] as const,
  deals: ["deals"] as const,
  deal: (id: number) => ["deal", id] as const,
  dashboard: ["dashboard"] as const,
};

// Reads

// Meta carries today's date, so it's checked every minute (and when the window gets focus).
// Left open past midnight, the page picks up the new day instead of disagreeing with the server.
export const useMeta = () =>
  useQuery({ queryKey: keys.meta, queryFn: () => api<Meta>("/meta"), staleTime: 60_000, refetchInterval: 60_000 });

/** Today's date from the backend, which owns it (YYYY-MM-DD). */
export function useToday(): string | undefined {
  return useMeta().data?.today;
}

export const useOrganizations = () =>
  useQuery({ queryKey: keys.organizations, queryFn: () => api<OrganizationRow[]>("/organizations") });

export const useOrganization = (id: number) =>
  useQuery({ queryKey: keys.organization(id), queryFn: () => api<Organization>(`/organizations/${id}`), enabled: Number.isFinite(id) });

export const useContacts = () => useQuery({ queryKey: keys.contacts, queryFn: () => api<ContactRow[]>("/contacts") });

export const useContact = (id: number) =>
  useQuery({ queryKey: keys.contact(id), queryFn: () => api<Contact>(`/contacts/${id}`), enabled: Number.isFinite(id) });

export const useDeals = () => useQuery({ queryKey: keys.deals, queryFn: () => api<Deal[]>("/deals") });

export const useDeal = (id: number) =>
  useQuery({ queryKey: keys.deal(id), queryFn: () => api<DealDetail>(`/deals/${id}`), enabled: Number.isFinite(id) });

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>("/dashboard") });

// Mutations. Records link to each other (counts, names, timelines, the dashboard), so a
// change refreshes every cached read except meta. Only the queries on screen refetch.

/**
 * Refetch what's on screen and mark the rest stale. Leaves out meta, the delete
 * dialogs' counts, and a record that was just deleted, which would only give a 404.
 */
export function refreshAll(queryClient: QueryClient, deleted?: readonly unknown[]) {
  return queryClient.invalidateQueries({
    predicate: (query) => {
      const [kind, id] = query.queryKey;
      if (kind === "meta" || kind === "impact") return false;
      return !(deleted && kind === deleted[0] && id === deleted[1]);
    },
  });
}

function useChange<TArgs, TResult>(fn: (args: TArgs) => Promise<TResult>, deletedKey?: (args: TArgs) => readonly unknown[]) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (_result, args) => refreshAll(queryClient, deletedKey?.(args)),
  });
}

export const useSaveOrganization = () =>
  useChange(({ id, input }: { id?: number; input: OrganizationInput }) =>
    id ? api<Organization>(`/organizations/${id}`, "PATCH", input) : api<Organization>("/organizations", "POST", input),
  );

export const useDeleteOrganization = () =>
  useChange((id: number) => api<OrganizationImpact>(`/organizations/${id}`, "DELETE"), keys.organization);

export const useSaveContact = () =>
  useChange(({ id, input }: { id?: number; input: Partial<ContactInput> }) =>
    id ? api<Contact>(`/contacts/${id}`, "PATCH", input) : api<Contact>("/contacts", "POST", input),
  );

export const useDeleteContact = () => useChange((id: number) => api<ContactImpact>(`/contacts/${id}`, "DELETE"), keys.contact);

export const useSaveDeal = () =>
  useChange(({ id, input }: { id?: number; input: Partial<DealInput> }) =>
    id ? api<DealDetail>(`/deals/${id}`, "PATCH", input) : api<DealDetail>("/deals", "POST", input),
  );

export const useDeleteDeal = () => useChange((id: number) => api<DealImpact>(`/deals/${id}`, "DELETE"), keys.deal);

export const useLogActivity = () => useChange((input: ActivityInput) => api<Activity>("/activities", "POST", input));

export const useUpdateActivity = () =>
  useChange(({ id, input }: { id: number; input: Partial<ActivityInput> }) => api<Activity>(`/activities/${id}`, "PATCH", input));

export const useDeleteActivity = () => useChange((id: number) => api<{ deleted: number }>(`/activities/${id}`, "DELETE"));

export const moveDealRequest = (id: number, stage: Stage, index: number) =>
  api<Deal>(`/deals/${id}/move`, "POST", { stage, index });

export const fetchImpact = {
  organization: (id: number) => api<OrganizationImpact>(`/organizations/${id}/delete-impact`),
  contact: (id: number) => api<ContactImpact>(`/contacts/${id}/delete-impact`),
  deal: (id: number) => api<DealImpact>(`/deals/${id}/delete-impact`),
};
