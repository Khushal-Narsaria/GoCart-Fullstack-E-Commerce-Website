import { defineConfig, devices } from "@playwright/test";

// Runs against the static export (`npm run build` first), the same artefact GitHub Pages serves.
export default defineConfig({
    testDir: "tests/e2e",
    timeout: 60_000,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? "github" : "list",
    use: { baseURL: "http://localhost:5103", trace: "retain-on-failure" },
    projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
    webServer: {
        command: "npx serve out -l 5103 --no-clipboard",
        url: "http://localhost:5103",
        reuseExistingServer: !process.env.CI,
    },
});
