import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keys } from "../api/queries";
import type { ContactRow, Meta, OrganizationRow } from "../api/types";
import { ToastProvider } from "../components/Toasts";
import { DealForm } from "./DealForm";

const org = (id: number, name: string) => ({ id, name }) as OrganizationRow;
const contact = (id: number, name: string, organization_id: number | null, organization_name: string | null) =>
  ({ id, name, organization_id, organization_name, status: "lead" }) as ContactRow;

const meta: Meta = {
  stages: [
    { key: "new", label: "New", probability: 10, open: true },
    { key: "qualified", label: "Qualified", probability: 25, open: true },
    { key: "proposal", label: "Proposal", probability: 50, open: true },
    { key: "negotiation", label: "Negotiation", probability: 75, open: true },
    { key: "won", label: "Won", probability: 100, open: false },
    { key: "lost", label: "Lost", probability: 0, open: false },
  ],
  statuses: [],
  kinds: [],
  today: "2026-11-27",
};

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(keys.meta, meta);
  client.setQueryData(keys.organizations, [org(1, "Fernwood Health"), org(2, "Kiln Analytics")]);
  client.setQueryData(keys.contacts, [contact(10, "Ellie Hart", 1, "Fernwood Health"), contact(11, "Priya Nair", null, null)]);
  render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <DealForm open onOpenChange={() => {}} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function choose(fieldName: string, option: string) {
  await userEvent.click(screen.getByRole("combobox", { name: fieldName }));
  await userEvent.click(await screen.findByRole("option", { name: new RegExp(option) }));
}

describe("DealForm", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fills in an empty organisation from the chosen contact (FRM-3)", async () => {
    renderForm();
    await choose("Main contact", "Ellie Hart");
    expect(screen.getByRole("combobox", { name: "Organisation" })).toHaveTextContent("Fernwood Health");
  });

  it("doesn't replace an organisation already chosen (FRM-3)", async () => {
    renderForm();
    await choose("Organisation", "Kiln Analytics");
    await choose("Main contact", "Ellie Hart");
    expect(screen.getByRole("combobox", { name: "Organisation" })).toHaveTextContent("Kiln Analytics");
  });

  it("shows the stage's usual probability until it's set by hand (STG-2)", async () => {
    renderForm();
    const probability = screen.getByLabelText(/Probability/);
    expect(probability).toHaveValue("10");
    await userEvent.selectOptions(screen.getByLabelText(/Stage/), "proposal");
    expect(probability).toHaveValue("50");
    await userEvent.clear(probability);
    await userEvent.type(probability, "40");
    await userEvent.selectOptions(screen.getByLabelText(/Stage/), "negotiation");
    expect(probability).toHaveValue("40");
  });

  it("shows the browser's checks under their fields before sending (FRM-2)", async () => {
    renderForm();
    await userEvent.click(screen.getByRole("button", { name: "Add deal" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
    expect(screen.getByText("Enter a value in pounds")).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("shows the server's field errors under their fields (FRM-2)", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ errors: { name: "That name is taken", value_pence: "Too much" } }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      }),
    );
    renderForm();
    await userEvent.type(screen.getByLabelText(/Name/), "MVP build");
    await userEvent.type(screen.getByLabelText(/Value/), "12,500");
    await userEvent.click(screen.getByRole("button", { name: "Add deal" }));

    expect(await screen.findByText("That name is taken")).toBeInTheDocument();
    expect(screen.getByText("Too much")).toBeInTheDocument();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("/api/deals");
    expect(JSON.parse(String(init?.body))).toMatchObject({ name: "MVP build", value_pence: 1_250_000, probability: 10, stage: "new" });
  });
});
