// Capture README screenshots from the static build at three viewports.
// Usage: npm run build && npx serve out -l 5103 & node scripts/screenshots.mjs
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL || "http://localhost:5103";
const OUT = "docs/screenshots";
const viewports = { mobile: { width: 375, height: 812 }, tablet: { width: 768, height: 1024 }, desktop: { width: 1280, height: 860 } };
const errors = [];

async function session(browser, vp, account) {
    const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.on("console", (m) => m.type() === "error" && errors.push(`${page.url()}: ${m.text()}`));
    page.on("pageerror", (e) => errors.push(`${page.url()}: ${e.message}`));
    await page.goto(`${BASE}/`);
    await page.evaluate(() => localStorage.setItem("gearloft:demo-banner-dismissed", "1"));
    if (account) {
        await page.goto(`${BASE}/login/`);
        await page.getByLabel("Email").fill(account[0]);
        await page.getByLabel("Password").fill(account[1]);
        await page.getByRole("button", { name: "Sign in", exact: true }).click();
        await page.waitForURL((u) => !u.pathname.startsWith("/login"));
    }
    return { ctx, page };
}

async function shot(page, path, name, full = false) {
    await page.goto(`${BASE}${path}`);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
}

const browser = await chromium.launch();
for (const [vpName, vp] of Object.entries(viewports)) {
    const { ctx, page } = await session(browser, vp, ["shopper@gearloft.demo", "demo-shopper-1"]);
    await shot(page, "/", `home-${vpName}`);
    await shot(page, "/product/?id=prd_02", `product-${vpName}`);
    if (vpName === "desktop") {
        await shot(page, "/", "home-full", true);
        await shot(page, "/shop/", "shop-desktop");
        await page.evaluate(() => localStorage.setItem("gearloft:cart:v1", JSON.stringify({ cartItems: { prd_02: 1, prd_11: 2 }, total: 3 })));
        await shot(page, "/cart/", "cart-desktop");
        await shot(page, "/orders/", "orders-desktop");
    }
    await ctx.close();
}
for (const [vpName, vp] of Object.entries(viewports)) {
    const { ctx, page } = await session(browser, vp, ["admin@gearloft.demo", "demo-admin-1"]);
    await shot(page, "/admin/", `admin-${vpName}`);
    if (vpName === "desktop") {
        await shot(page, "/admin/approve/", "admin-approve-desktop");
        await shot(page, "/admin/coupons/", "admin-coupons-desktop");
    }
    await ctx.close();
}
{
    const { ctx, page } = await session(browser, viewports.desktop, ["seller@gearloft.demo", "demo-seller-1"]);
    await shot(page, "/store/", "seller-desktop");
    await shot(page, "/store/manage-product/", "seller-products-desktop");
    await shot(page, "/store/orders/", "seller-orders-desktop");
    await page.evaluate(() => localStorage.removeItem("gearloft:session:v1"));
    await shot(page, "/login/", "login-desktop");
    await ctx.close();
}
await browser.close();
if (errors.length) {
    console.error("Console errors:\n" + errors.join("\n"));
    process.exit(1);
}
console.log("Screenshots saved to", OUT);
