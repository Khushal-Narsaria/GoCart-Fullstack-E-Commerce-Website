import type { Page } from "@playwright/test";

/** Collect console errors and uncaught exceptions so a test can assert there were none. */
export function trackErrors(page: Page) {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(e.message));
    return errors;
}
