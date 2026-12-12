import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export const MAX_QTY = 20;

export interface CartState {
    total: number;
    cartItems: Record<string, number>;
}

const initialState: CartState = { total: 0, cartItems: {} };
const recount = (s: CartState) => {
    s.total = Object.values(s.cartItems).reduce((a, b) => a + b, 0);
};

const cartSlice = createSlice({
    name: "cart",
    initialState,
    reducers: {
        addToCart(state, action: PayloadAction<{ productId: string }>) {
            const { productId } = action.payload;
            state.cartItems[productId] = Math.min(MAX_QTY, (state.cartItems[productId] ?? 0) + 1);
            recount(state);
        },
        removeFromCart(state, action: PayloadAction<{ productId: string }>) {
            const { productId } = action.payload;
            const q = state.cartItems[productId];
            if (!q) return;
            if (q <= 1) delete state.cartItems[productId];
            else state.cartItems[productId] = q - 1;
            recount(state);
        },
        deleteItemFromCart(state, action: PayloadAction<{ productId: string }>) {
            delete state.cartItems[action.payload.productId];
            recount(state);
        },
        /** Restore from localStorage; sanitises anything malformed. */
        setCart(state, action: PayloadAction<{ cartItems?: Record<string, unknown> }>) {
            const clean: Record<string, number> = {};
            for (const [k, v] of Object.entries(action.payload?.cartItems ?? {})) {
                const n = Number(v);
                if (Number.isInteger(n) && n > 0) clean[k] = Math.min(MAX_QTY, n);
            }
            state.cartItems = clean;
            recount(state);
        },
        clearCart(state) {
            state.cartItems = {};
            state.total = 0;
        },
    },
});

export const { addToCart, removeFromCart, deleteItemFromCart, setCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
