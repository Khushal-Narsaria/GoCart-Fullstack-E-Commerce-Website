import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { MarketApi, ProductView } from "../data/types";

export interface ProductState {
    list: ProductView[];
    status: "idle" | "loading" | "ready" | "error";
    error: string | null;
}

const initialState: ProductState = { list: [], status: "idle", error: null };

export const fetchProducts = createAsyncThunk<ProductView[], void, { extra: { getApi: () => Promise<MarketApi> } }>(
    "product/fetch",
    async (_, { extra }) => (await extra.getApi()).listProducts(),
);

const productSlice = createSlice({
    name: "product",
    initialState,
    reducers: {},
    extraReducers: (b) => {
        b.addCase(fetchProducts.pending, (s) => {
            s.status = s.list.length ? "ready" : "loading";
            s.error = null;
        })
            .addCase(fetchProducts.fulfilled, (s, a) => {
                s.list = a.payload;
                s.status = "ready";
            })
            .addCase(fetchProducts.rejected, (s, a) => {
                s.status = "error";
                s.error = a.error.message ?? "Could not load products";
            });
    },
});

export default productSlice.reducer;
