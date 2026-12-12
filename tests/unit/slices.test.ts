import { describe, expect, it } from "vitest";
import cart, { addToCart, clearCart, deleteItemFromCart, MAX_QTY, removeFromCart, setCart } from "@/lib/features/cartSlice";
import { setHashIterations } from "@/lib/data/core";
import { MemorySession, SnapshotDatabase } from "@/lib/data/db";
import { Marketplace } from "@/lib/data/marketplace";
import { buildSeed, DEMO_ACCOUNTS } from "@/lib/data/seed";
import { fetchProducts } from "@/lib/features/productSlice";
import { loadSession, signIn, signOut } from "@/lib/features/authSlice";
import { makeStore } from "@/lib/store";

setHashIterations(1000);

describe("cartSlice", () => {
    it("adds, removes and deletes items with a consistent total", () => {
        let s = cart(undefined, addToCart({ productId: "a" }));
        s = cart(s, addToCart({ productId: "a" }));
        s = cart(s, addToCart({ productId: "b" }));
        expect(s).toEqual({ cartItems: { a: 2, b: 1 }, total: 3 });
        s = cart(s, removeFromCart({ productId: "a" }));
        s = cart(s, removeFromCart({ productId: "b" }));
        expect(s).toEqual({ cartItems: { a: 1 }, total: 1 });
        // removing something not in the cart must not corrupt the total
        s = cart(s, removeFromCart({ productId: "zzz" }));
        expect(s.total).toBe(1);
        s = cart(s, deleteItemFromCart({ productId: "a" }));
        expect(s).toEqual({ cartItems: {}, total: 0 });
    });
    it("caps quantity and sanitises restored carts", () => {
        let s = cart(undefined, setCart({ cartItems: { a: MAX_QTY } }));
        s = cart(s, addToCart({ productId: "a" }));
        expect(s.cartItems.a).toBe(MAX_QTY);
        s = cart(s, setCart({ cartItems: { a: "3", b: -1, c: 1.5, d: "x", e: 500 } }));
        expect(s).toEqual({ cartItems: { a: 3, e: MAX_QTY }, total: 3 + MAX_QTY });
        expect(cart(s, clearCart())).toEqual({ cartItems: {}, total: 0 });
    });
});

describe("store thunks", () => {
    it("loads products and manages the session through the data layer", async () => {
        const db = new SnapshotDatabase(await buildSeed());
        const api = new Marketplace(db, new MemorySession());
        const store = makeStore(async () => api);
        await store.dispatch(fetchProducts());
        expect(store.getState().product.status).toBe("ready");
        expect(store.getState().product.list).toHaveLength(16);

        await store.dispatch(loadSession());
        expect(store.getState().auth).toEqual({ user: null, status: "ready" });
        const a = DEMO_ACCOUNTS[0];
        const res = await store.dispatch(signIn({ email: a.email, password: "wrong-password" }));
        expect(res.type).toBe("auth/signIn/rejected");
        await store.dispatch(signIn({ email: a.email, password: a.password }));
        expect(store.getState().auth.user?.role).toBe("admin");
        await store.dispatch(signOut());
        expect(store.getState().auth.user).toBeNull();
    });
});
