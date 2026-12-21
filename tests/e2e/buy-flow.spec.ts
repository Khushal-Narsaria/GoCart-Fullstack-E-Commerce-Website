import { expect, test } from "@playwright/test";
import { trackErrors } from "./track";

test("a new customer signs up, uses a first-order coupon and places an order", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Everyday tech for work and play.");

    // Browse to a product and add it to the cart
    await page.goto("/shop/?category=Audio");
    await page.getByRole("link", { name: /Halo Over-Ear Headphones/ }).click();
    await expect(page.getByRole("heading", { name: "Halo Over-Ear Headphones" })).toBeVisible();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("button", { name: "Increase quantity of Halo Over-Ear Headphones" }).click();
    await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();

    // Checkout requires an account
    await page.goto("/cart/");
    await page.getByRole("link", { name: "Sign in to check out" }).click();
    await page.getByRole("tab", { name: "Create account" }).click();
    await page.getByLabel("Name").fill("Taylor Test");
    await page.getByLabel("Email").fill(`taylor+${Date.now()}@example.com`);
    await page.getByLabel("Password").fill("a-strong-password");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/cart\/?$/);

    // Subtotal is computed from catalogue prices: 2 x $149
    await expect(page.locator("dl")).toContainText("$298.00");

    // An invalid coupon is rejected; the first-order coupon works
    await page.getByLabel("Coupon code").fill("NOPE");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.locator("main [role=alert]")).toContainText("Coupon not found");
    await page.getByLabel("Coupon code").fill("welcome15");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.locator("dl")).toContainText("−$44.70");
    await expect(page.locator("dl")).toContainText("$253.30");

    // Add an address and place the order
    await page.getByRole("button", { name: "Add address" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Street address").fill("1 Test Street");
    await dialog.getByLabel("City").fill("Testville");
    await dialog.getByLabel("State / region").fill("CA");
    await dialog.getByLabel("ZIP / postal code").fill("94000");
    await dialog.getByLabel("Country").fill("United States");
    await dialog.getByLabel("Phone").fill("+1 555 0100");
    await dialog.getByRole("button", { name: "Save address" }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: /Place order/ }).click();

    await expect(page).toHaveURL(/\/orders\/?\?placed=1/);
    await expect(page.locator("main [role=status]").filter({ hasText: "Order placed" })).toBeVisible();
    await expect(page.getByText("Halo Over-Ear Headphones")).toBeVisible();
    await expect(page.getByText("$253.30")).toBeVisible();
    await expect(page.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();

    // The order persists across reloads (browser store)
    await page.reload();
    await expect(page.getByText("$253.30")).toBeVisible();
    expect(errors).toEqual([]);
});

test("newsletter signup is persisted", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Email address").fill("fan@example.com");
    await page.getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByText("You're subscribed. Thanks!")).toBeVisible();
    await page.getByLabel("Email address").fill("fan@example.com");
    await page.getByRole("button", { name: "Subscribe" }).click();
    await expect(page.getByText("You're already on the list.")).toBeVisible();
});
