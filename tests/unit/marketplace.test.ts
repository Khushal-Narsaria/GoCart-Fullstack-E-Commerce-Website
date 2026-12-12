import { beforeEach, describe, expect, it } from "vitest";
import { setHashIterations } from "@/lib/data/core";
import { MemorySession, SnapshotDatabase } from "@/lib/data/db";
import { createLocalApi, DB_KEY, type KeyValueStorage } from "@/lib/data/local";
import { Marketplace } from "@/lib/data/marketplace";
import { buildSeed, DEMO_ACCOUNTS } from "@/lib/data/seed";

setHashIterations(1000);

const acct = (role: string) => DEMO_ACCOUNTS.find((a) => a.id === `usr_${role}`)!;

let snapshot: Awaited<ReturnType<typeof buildSeed>>;
let db: SnapshotDatabase;

/** One Marketplace per "browser tab", all sharing the same database. */
function as() {
    return new Marketplace(db, new MemorySession());
}
async function signedIn(role: "admin" | "seller" | "customer" | "pending") {
    const m = as();
    const a = acct(role);
    await m.signIn({ email: a.email, password: a.password });
    return m;
}

beforeEach(async () => {
    snapshot = snapshot ?? (await buildSeed());
    db = new SnapshotDatabase(JSON.parse(JSON.stringify(snapshot)));
});

describe("auth", () => {
    it("signs up with a hashed password and rejects duplicates", async () => {
        const m = as();
        const user = await m.signUp({ name: "Ada", email: "ADA@example.com ", password: "longenough" });
        expect(user).toMatchObject({ email: "ada@example.com", role: "customer" });
        expect(user).not.toHaveProperty("passwordHash");
        const stored = await db.users.findOne({ email: "ada@example.com" });
        expect(stored?.passwordHash).not.toContain("longenough");
        await expect(as().signUp({ name: "Ada", email: "ada@example.com", password: "longenough" })).rejects.toThrow(/already exists/);
    });
    it("cannot self-register as admin", async () => {
        const u = await as().signUp({ name: "Eve", email: "eve@example.com", password: "longenough", role: "admin" as never });
        expect(u.role).toBe("customer");
    });
    it("rejects wrong passwords and short passwords", async () => {
        await expect(as().signIn({ email: acct("admin").email, password: "nope" })).rejects.toThrow(/Incorrect/);
        await expect(as().signUp({ name: "Bob", email: "bob@example.com", password: "short" })).rejects.toThrow(/8 characters/);
    });
});

describe("role guards", () => {
    it("blocks admin endpoints for non-admins", async () => {
        await expect(as().adminDashboard()).rejects.toMatchObject({ status: 401 });
        await expect((await signedIn("customer")).adminDashboard()).rejects.toMatchObject({ status: 403 });
        await expect((await signedIn("seller")).createCoupon({ code: "X123", description: "x off", discount: 5, forNewUser: false, expiresAt: "2999-01-01" })).rejects.toMatchObject({ status: 403 });
    });
    it("blocks a seller from editing another store's product", async () => {
        const seller = await signedIn("seller");
        const lumenProduct = snapshot.products.find((p) => p.storeId === "sto_lumen")!;
        await expect(seller.toggleStock(lumenProduct.id)).rejects.toThrow(/not found/);
    });
});

describe("store onboarding", () => {
    it("customer applies, admin approves, store goes live", async () => {
        const applicant = as();
        await applicant.signUp({ name: "Mia", email: "mia@example.com", password: "longenough" });
        const store = await applicant.createStore({ name: "Mia Makes", username: "mia-makes", description: "Handmade desk accessories and cables.", email: "mia@example.com", contact: "+1 555 0100", address: "5 Elm Street, Boston" });
        expect(store.status).toBe("pending");
        expect((await applicant.me())?.role).toBe("seller");
        await expect(applicant.createProduct({ name: "Cable Tidy", description: "A leather cable tidy for your desk.", mrp: 20, price: 15, category: "Accessories", images: ["/x.webp"] })).rejects.toThrow(/approval/);
        expect(await as().getStore("mia-makes")).toBeNull();

        const admin = await signedIn("admin");
        const pending = await admin.listStores("pending");
        expect(pending.map((s) => s.username)).toContain("mia-makes");
        await admin.setStoreStatus(store.id, "approved");

        const product = await applicant.createProduct({ name: "Cable Tidy", description: "A leather cable tidy for your desk.", mrp: 20, price: 15, category: "Accessories", images: ["/x.webp"] });
        const listed = await as().listProducts({ storeUsername: "mia-makes" });
        expect(listed.map((p) => p.id)).toEqual([product.id]);

        await admin.toggleStoreActive(store.id);
        expect(await as().listProducts({ storeUsername: "mia-makes" })).toEqual([]);
    });
    it("rejects duplicate usernames", async () => {
        const m = as();
        await m.signUp({ name: "Dup", email: "dup@example.com", password: "longenough" });
        await expect(m.createStore({ name: "Pulse Clone", username: "pulse-audio", description: "Trying to take a taken username.", email: "d@example.com", contact: "+1 555 0100", address: "1 Main Street" })).rejects.toThrow(/taken/);
    });
});

describe("products", () => {
    it("seller adds, edits and toggles a product", async () => {
        const seller = await signedIn("seller");
        const p = await seller.createProduct({ name: "Studio Cable", description: "Braided 3.5 mm cable, 1.5 m long.", mrp: 25, price: 19, category: "Audio", images: ["/x.webp"] });
        const edited = await seller.updateProduct(p.id, { name: "Studio Cable 2 m", description: "Braided 3.5 mm cable, 2 m long.", mrp: 25, price: 21, category: "Audio", images: ["/x.webp"] });
        expect(edited).toMatchObject({ name: "Studio Cable 2 m", price: 21 });
        expect((await seller.toggleStock(p.id)).inStock).toBe(false);
        const q = await as().quote([{ productId: p.id, quantity: 1 }]);
        expect(q.unavailable).toEqual([p.id]);
        await expect(seller.updateProduct(p.id, { ...edited, price: 30 })).rejects.toThrow(/higher than the list price/);
    });
});

describe("checkout", () => {
    it("places an order with a coupon, split per store, with server-side totals", async () => {
        const shopper = await signedIn("customer");
        const [address] = await shopper.listAddresses();
        const pulse = snapshot.products.find((p) => p.storeId === "sto_pulse")!;
        const kinetic = snapshot.products.find((p) => p.storeId === "sto_kinetic")!;
        const items = [{ productId: pulse.id, quantity: 2 }, { productId: kinetic.id, quantity: 1 }];
        const quote = await shopper.quote(items, "loft10");
        const orders = await shopper.placeOrder({ items, addressId: address.id, couponCode: "LOFT10" });
        expect(orders).toHaveLength(2);
        expect(new Set(orders.map((o) => o.checkoutId)).size).toBe(1);
        const total = Math.round(orders.reduce((s, o) => s + o.total, 0) * 100) / 100;
        expect(total).toBe(quote.total);
        expect(quote.subtotal).toBe(pulse.price * 2 + kinetic.price);
        expect(orders.every((o) => o.status === "ORDER_PLACED" && o.coupon?.code === "LOFT10")).toBe(true);
        expect((await shopper.myOrders()).length).toBe(3 + 2);
    });
    it("enforces new-user coupons and address ownership", async () => {
        const shopper = await signedIn("customer");
        await expect(shopper.quote([{ productId: "prd_01", quantity: 1 }], "WELCOME15")).rejects.toThrow(/first order/);
        const fresh = as();
        await fresh.signUp({ name: "New", email: "new@example.com", password: "longenough" });
        const q = await fresh.quote([{ productId: "prd_01", quantity: 1 }], "WELCOME15");
        expect(q.discount).toBe(Math.round(snapshot.products[0].price * 15) / 100);
        await expect(fresh.placeOrder({ items: [{ productId: "prd_01", quantity: 1 }], addressId: "adr_demo" })).rejects.toThrow(/delivery address/);
    });
    it("rejects an order with an unavailable item", async () => {
        const shopper = await signedIn("customer");
        await expect(shopper.placeOrder({ items: [{ productId: "missing", quantity: 1 }], addressId: "adr_demo" })).rejects.toThrow(/no longer available/);
    });
});

describe("seller order management and reviews", () => {
    it("seller moves an order to delivered, customer can then review once", async () => {
        const shopper = await signedIn("customer");
        const [order] = await shopper.placeOrder({ items: [{ productId: "prd_02", quantity: 1 }], addressId: "adr_demo" });
        await expect(shopper.rateProduct({ orderId: order.id, productId: "prd_02", rating: 5, review: "Great sound" })).rejects.toThrow(/delivered/);

        const seller = await signedIn("seller");
        const before = await seller.sellerDashboard();
        expect((await seller.listStoreOrders()).map((o) => o.id)).toContain(order.id);
        const delivered = await seller.updateOrderStatus(order.id, "DELIVERED");
        expect(delivered.isPaid).toBe(true);
        const after = await seller.sellerDashboard();
        expect(after.totalEarnings).toBeCloseTo(before.totalEarnings + order.total, 2);
        await expect(seller.updateOrderStatus(order.id, "SHIPPED")).rejects.toThrow(/closed/);

        await shopper.rateProduct({ orderId: order.id, productId: "prd_02", rating: 5, review: "Great sound" });
        await expect(shopper.rateProduct({ orderId: order.id, productId: "prd_02", rating: 4, review: "Again" })).rejects.toThrow(/already/);
        const detail = await as().getProduct("prd_02");
        expect(detail?.ratingCount).toBe(1);
    });
    it("seller cannot update another store's order", async () => {
        const seller = await signedIn("seller");
        await expect(seller.updateOrderStatus("ord_demo3", "SHIPPED")).rejects.toThrow(/not found/);
    });
});

describe("admin", () => {
    it("computes the dashboard from real orders", async () => {
        const admin = await signedIn("admin");
        const d = await admin.adminDashboard();
        const expected = Math.round(snapshot.orders.reduce((s, o) => s + o.total, 0) * 100) / 100;
        expect(d).toMatchObject({ orders: 3, revenue: expected, stores: 3, pendingStores: 1, products: snapshot.products.length });
        expect(d.ordersByDay.reduce((s, x) => s + x.orders, 0)).toBe(3);
    });
    it("creates, validates at checkout, and deletes coupons", async () => {
        const admin = await signedIn("admin");
        await admin.createCoupon({ code: "flash30", description: "Flash sale", discount: 30, forNewUser: false, expiresAt: "2999-01-01" });
        await expect(admin.createCoupon({ code: "FLASH30", description: "dup", discount: 5, forNewUser: false, expiresAt: "2999-01-01" })).rejects.toThrow(/exists/);
        const shopper = await signedIn("customer");
        expect((await shopper.quote([{ productId: "prd_01", quantity: 1 }], "FLASH30")).coupon?.discount).toBe(30);
        await admin.deleteCoupon("flash30");
        await expect(shopper.quote([{ productId: "prd_01", quantity: 1 }], "FLASH30")).rejects.toThrow(/not found/);
    });
});

describe("newsletter", () => {
    it("persists subscribers and de-duplicates", async () => {
        const m = as();
        expect(await m.subscribe("Fan@Example.com")).toEqual({ alreadySubscribed: false });
        expect(await m.subscribe("fan@example.com")).toEqual({ alreadySubscribed: true });
        await expect(m.subscribe("not-an-email")).rejects.toThrow(/valid email/);
        expect((await db.subscribers.all()).length).toBe(1);
    });
});

describe("browser store", () => {
    it("seeds once, persists writes and restores the session", async () => {
        const mem = new Map<string, string>();
        const storage: KeyValueStorage = {
            getItem: (k) => mem.get(k) ?? null,
            setItem: (k, v) => void mem.set(k, v),
            removeItem: (k) => void mem.delete(k),
        };
        const api = await createLocalApi(storage);
        expect((await api.listProducts()).length).toBe(16);
        await api.signIn({ email: acct("customer").email, password: acct("customer").password });
        await api.subscribe("persist@example.com");
        const reopened = await createLocalApi(storage);
        expect((await reopened.me())?.email).toBe(acct("customer").email);
        expect(JSON.parse(mem.get(DB_KEY)!).subscribers).toHaveLength(1);
    });
});
