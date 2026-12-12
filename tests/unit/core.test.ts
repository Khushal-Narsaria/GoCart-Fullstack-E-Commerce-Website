import { describe, expect, it } from "vitest";
import {
    checkCoupon, hashPassword, priceCart, setHashIterations, splitByStore,
    validateCouponInput, validateProductInput, validateStoreInput, verifyPassword,
} from "@/lib/data/core";
import type { CouponRecord, ProductRecord, StoreRecord } from "@/lib/data/types";

setHashIterations(1000);

const store = (id: string, extra: Partial<StoreRecord> = {}): StoreRecord => ({
    id, userId: "u", name: id, username: id, description: "", email: "", contact: "", address: "", logo: "",
    status: "approved", isActive: true, createdAt: "", updatedAt: "", ...extra,
});
const product = (id: string, storeId: string, price: number, extra: Partial<ProductRecord> = {}): ProductRecord => ({
    id, storeId, name: id, description: "", mrp: price * 2, price, images: ["/x.webp"], category: "Audio",
    inStock: true, createdAt: "", updatedAt: "", ...extra,
});
const coupon = (extra: Partial<CouponRecord> = {}): CouponRecord => ({
    id: "SAVE10", code: "SAVE10", description: "10% off", discount: 10, forNewUser: false,
    expiresAt: "2999-01-01T00:00:00.000Z", createdAt: "", ...extra,
});

describe("password hashing", () => {
    it("verifies the right password and rejects a wrong one", async () => {
        const { hash, salt } = await hashPassword("correct horse");
        expect(hash).toMatch(/^pbkdf2\$1000\$[0-9a-f]{64}$/);
        expect(hash).not.toContain("correct horse");
        expect(await verifyPassword("correct horse", salt, hash)).toBe(true);
        expect(await verifyPassword("wrong horse", salt, hash)).toBe(false);
    });
    it("uses a fresh salt each time", async () => {
        const a = await hashPassword("same");
        const b = await hashPassword("same");
        expect(a.salt).not.toBe(b.salt);
        expect(a.hash).not.toBe(b.hash);
    });
});

describe("priceCart", () => {
    const ctx = (c: CouponRecord | null = null) => ({
        products: new Map([
            ["a", product("a", "s1", 19.99)],
            ["b", product("b", "s2", 5.5)],
            ["oos", product("oos", "s1", 3, { inStock: false })],
            ["hidden", product("hidden", "s3", 3)],
        ]),
        liveStores: new Map([["s1", store("s1")], ["s2", store("s2")]]),
        coupon: c,
    });

    it("uses catalogue prices and ignores anything the client sends", () => {
        const q = priceCart([{ productId: "a", quantity: 3, price: 0.01 } as never], ctx());
        expect(q.subtotal).toBe(59.97);
        expect(q.total).toBe(59.97);
    });

    it("drops unavailable products", () => {
        const q = priceCart([{ productId: "a", quantity: 1 }, { productId: "oos", quantity: 1 }, { productId: "hidden", quantity: 1 }, { productId: "nope", quantity: 1 }], ctx());
        expect(q.lines.map((l) => l.productId)).toEqual(["a"]);
        expect(q.unavailable).toEqual(["oos", "hidden", "nope"]);
    });

    it("rejects invalid quantities", () => {
        expect(() => priceCart([{ productId: "a", quantity: 0 }], ctx())).toThrow(/Quantities/);
        expect(() => priceCart([{ productId: "a", quantity: 1.5 }], ctx())).toThrow();
        expect(() => priceCart([{ productId: "a", quantity: 99 }], ctx())).toThrow();
    });

    it("applies a coupon so the total equals the sum of split orders", () => {
        const q = priceCart([{ productId: "a", quantity: 1 }, { productId: "b", quantity: 3 }], ctx(coupon()));
        expect(q.subtotal).toBe(36.49);
        const parts = splitByStore(q);
        expect(parts).toHaveLength(2);
        const sum = Math.round(parts.reduce((s, p) => s + p.total, 0) * 100) / 100;
        expect(sum).toBe(q.total);
        expect(q.discount).toBe(3.65);
    });
});

describe("checkCoupon", () => {
    it("rejects expired, unknown and new-user-only coupons", () => {
        expect(() => checkCoupon(null, 0)).toThrow(/not found/);
        expect(() => checkCoupon(coupon({ expiresAt: "2000-01-01T00:00:00.000Z" }), 0)).toThrow(/expired/);
        expect(() => checkCoupon(coupon({ forNewUser: true }), 2)).toThrow(/first order/);
        expect(checkCoupon(coupon({ forNewUser: true }), 0).code).toBe("SAVE10");
    });
});

describe("validation", () => {
    const good = { name: "Desk Lamp", description: "A warm, dimmable desk lamp for late nights.", mrp: 40, price: 30, category: "Decor", images: ["/catalog/x.webp"] };
    it("accepts a valid product and normalises money", () => {
        expect(validateProductInput({ ...good, price: 29.999 }).price).toBe(30);
    });
    it("rejects bad products", () => {
        expect(() => validateProductInput({ ...good, price: 50 })).toThrow(/higher than the list price/);
        expect(() => validateProductInput({ ...good, images: [] })).toThrow(/image/);
        expect(() => validateProductInput({ ...good, images: ["javascript:alert(1)"] })).toThrow();
        expect(() => validateProductInput({ ...good, name: "x" })).toThrow(/name/);
    });
    it("validates store usernames", () => {
        const s = { name: "My Shop", username: "My-Shop", description: "We sell carefully chosen things.", email: "a@b.co", contact: "+1 555 0100", address: "1 Main Street" };
        expect(validateStoreInput(s).username).toBe("my-shop");
        expect(() => validateStoreInput({ ...s, username: "bad name!" })).toThrow(/Username/);
    });
    it("validates coupons", () => {
        const c = validateCouponInput({ code: "spring25", description: "Spring sale", discount: 25, forNewUser: false, expiresAt: "2999-03-01" });
        expect(c.code).toBe("SPRING25");
        expect(() => validateCouponInput({ ...c, discount: 95 })).toThrow(/1 to 90/);
        expect(() => validateCouponInput({ ...c, expiresAt: "2001-01-01" })).toThrow(/future/);
    });
});
