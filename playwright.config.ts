import path from "node:path";
import { defineConfig } from "@playwright/test";

// The end-to-end tests run their own backend and frontend on other ports, with their
// own database file, so they never touch the app's real data (DAT-4).
const API_PORT = 8001;
const WEB_PORT = 5174;
const E2E_DB = path.join(__dirname, "backend", "data", "vogo-e2e.db").replace(/\\/g, "/");

export const E2E_DATABASE_URL = `sqlite:///${E2E_DB}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [["list"]],
  use: {
    channel: "chrome",
    baseURL: `http://localhost:${WEB_PORT}`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: `uv run uvicorn app.main:app --app-dir backend --port ${API_PORT}`,
      url: `http://localhost:${API_PORT}/api/meta`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        DATABASE_URL: E2E_DATABASE_URL,
        VOGO_TEST_MODE: "1",
      },
    },
    {
      // --bypass-lock lets the tests run while `npm run dev` is also running.
      command: `npm run dev --workspace frontend -- --port ${WEB_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        VOGO_API_PORT: String(API_PORT),
      },
    },
  ],
});
