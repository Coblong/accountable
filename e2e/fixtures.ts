import { test as base, expect } from "@playwright/test";

const API = "http://localhost:8001";

/**
 * Every test starts from fresh sample data, and fails if the browser logs an error or
 * warning (QLT-3) or the page asks for anything outside localhost (QLT-1).
 */
export const test = base.extend<{ problems: string[]; allowConsole: RegExp[] }>({
  /** A test can add patterns for console messages it expects, such as a 404 for a missing record. */
  allowConsole: async ({}, use) => {
    await use([]);
  },
  problems: [
    async ({ page, request, allowConsole }, use) => {
      const reset = await request.post(`${API}/api/test/reset`);
      expect(reset.ok(), "reset the test database").toBeTruthy();

      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") {
          problems.push(`console ${message.type()}: ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
      page.on("request", (req) => {
        const url = new URL(req.url());
        if (!["localhost", "127.0.0.1"].includes(url.hostname) && !["data:", "blob:"].includes(url.protocol)) {
          problems.push(`request outside localhost: ${req.url()}`);
        }
      });

      await use(problems);

      const unexpected = problems.filter((p) => !allowConsole.some((pattern) => pattern.test(p)));
      expect(unexpected, "console errors, warnings or outside requests").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/** Today, as the backend sees it. */
export async function serverToday(request: import("@playwright/test").APIRequestContext): Promise<string> {
  const meta = await (await request.get(`${API}/api/meta`)).json();
  return meta.today as string;
}

export async function apiGet<T>(request: import("@playwright/test").APIRequestContext, path: string): Promise<T> {
  const response = await request.get(`${API}/api${path}`);
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as T;
}

export const API_URL = API;
