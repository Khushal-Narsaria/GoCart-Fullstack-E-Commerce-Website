import { expect, test } from "@playwright/test";
import { trackErrors } from "./track";

async function login(page: import("@playwright/test").Page, email: string, password: string) {
    await page.goto("/login/");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

test("admin pages are guarded by role", async ({ page }) => {
    await page.goto("/admin/");
    await expect(page).toHaveURL(/\/login\/?\?next=%2Fadmin/);
    await login(page, "shopper@gearloft.demo", "demo-shopper-1");
    await page.goto("/admin/");
    await expect(page.getByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
});

test("a seller applies, the admin approves, and the seller lists a product", async ({ page }) => {
    const errors = trackErrors(page);
    const stamp = Date.now().toString(36);

    // Seller signs up and applies
    await page.goto("/login/?mode=signup");
    await page.getByLabel("Name").fill("Robin Maker");
    await page.getByLabel("Email").fill(`robin+${stamp}@example.com`);
    await page.getByLabel("Password").fill("a-strong-password");
    await page.getByRole("radio", { name: "Sell" }).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/create-store\/?$/);
    await page.getByLabel("Store name").fill("Robin Makes");
    await page.getByLabel("Store username").fill(`robin-${stamp}`);
    await page.getByLabel("Description").fill("Hand-built mechanical keyboards and desk mats.");
    await page.getByLabel("Contact email").fill("robin@example.com");
    await page.getByLabel("Contact number").fill("+1 555 0123");
    await page.getByLabel("Business address").fill("10 Workshop Road, Leeds");
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByRole("heading", { name: "Application under review" })).toBeVisible();

    // Seller dashboard is locked until approval
    await page.goto("/store/");
    await expect(page.getByRole("heading", { name: "Waiting for approval" })).toBeVisible();

    // Admin approves
    await page.evaluate(() => localStorage.removeItem("gearloft:session:v1"));
    await login(page, "admin@gearloft.demo", "demo-admin-1");
    await expect(page).toHaveURL(/\/admin\/?$/);
    await expect(page.getByText(/store applications? waiting for review/)).toBeVisible();
    await page.getByRole("link", { name: "Approvals" }).first().click();
    const card = page.locator("article", { hasText: "Robin Makes" });
    await card.getByRole("button", { name: "Approve" }).click();
    await expect(card).toBeHidden();

    // Seller can now publish a product, which appears in the shop
    await page.evaluate(() => localStorage.removeItem("gearloft:session:v1"));
    await login(page, `robin+${stamp}@example.com`, "a-strong-password");
    await expect(page).toHaveURL(/\/store\/?$/);
    await page.goto("/store/add-product/");
    await page.setInputFiles("#product-images-input", "public/catalog/product-11.webp");
    await page.getByLabel("Name").fill("Walnut Keyboard");
    await page.getByLabel("Description").fill("A 65% mechanical keyboard in a solid walnut case.");
    await page.getByLabel("List price ($)").fill("220");
    await page.getByLabel("Offer price ($)").fill("249");
    await page.getByLabel("Category").selectOption("Accessories");
    await page.getByRole("button", { name: "Publish product" }).click();
    await expect(page.locator("main [role=alert]")).toContainText("cannot be higher than the list price");
    await page.getByLabel("Offer price ($)").fill("199");
    await page.getByRole("button", { name: "Publish product" }).click();
    await expect(page).toHaveURL(/manage-product/);
    await expect(page.getByRole("link", { name: "Walnut Keyboard", exact: true })).toBeVisible();

    await page.goto(`/shop/store/?u=robin-${stamp}`);
    await expect(page.getByRole("heading", { name: "Robin Makes" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Walnut Keyboard/ })).toBeVisible();
    expect(errors).toEqual([]);
});
