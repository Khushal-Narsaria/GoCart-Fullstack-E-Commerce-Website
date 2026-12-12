'use client'
import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import { makeStore } from "@/lib/store";
import { getApi } from "@/lib/api";
import { setCart } from "@/lib/features/cartSlice";
import { fetchProducts } from "@/lib/features/productSlice";
import { loadSession } from "@/lib/features/authSlice";

const CART_KEY = "gearloft:cart:v1";

export default function Providers({ children }) {
    const storeRef = useRef(null);
    if (!storeRef.current) storeRef.current = makeStore(getApi);

    // Restore the cart and session after mount so pre-rendered HTML still matches.
    useEffect(() => {
        const store = storeRef.current;
        try {
            const saved = JSON.parse(localStorage.getItem(CART_KEY) || "null");
            if (saved?.cartItems) store.dispatch(setCart(saved));
        } catch { /* ignore a corrupt cart */ }
        store.dispatch(loadSession());
        store.dispatch(fetchProducts());
        let last = store.getState().cart;
        return store.subscribe(() => {
            const cart = store.getState().cart;
            if (cart === last) return;
            last = cart;
            try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* storage full */ }
        });
    }, []);

    return (
        <Provider store={storeRef.current}>
            <Toaster
                position="bottom-right"
                toastOptions={{
                    style: { background: "#1d1a17", color: "#f5f1ea", border: "1px solid #2e2a26", borderRadius: "12px", fontSize: "14px" },
                    success: { iconTheme: { primary: "#e8b04b", secondary: "#1c1206" } },
                }}
            />
            {children}
        </Provider>
    );
}
