import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import type { MarketApi, PublicUser, SignInInput, SignUpInput } from "../data/types";

type Extra = { extra: { getApi: () => Promise<MarketApi> } };

export interface AuthState {
    user: PublicUser | null;
    status: "unknown" | "ready";
}

const initialState: AuthState = { user: null, status: "unknown" };

export const loadSession = createAsyncThunk<PublicUser | null, void, Extra>("auth/load", async (_, { extra }) =>
    (await extra.getApi()).me(),
);
export const signIn = createAsyncThunk<PublicUser, SignInInput, Extra>("auth/signIn", async (input, { extra }) =>
    (await extra.getApi()).signIn(input),
);
export const signUp = createAsyncThunk<PublicUser, SignUpInput, Extra>("auth/signUp", async (input, { extra }) =>
    (await extra.getApi()).signUp(input),
);
export const signOut = createAsyncThunk<void, void, Extra>("auth/signOut", async (_, { extra }) =>
    (await extra.getApi()).signOut(),
);

const authSlice = createSlice({
    name: "auth",
    initialState,
    reducers: {
        /** e.g. after a customer applies for a store and becomes a seller */
        setUser(state, action: { payload: PublicUser | null }) {
            state.user = action.payload;
        },
    },
    extraReducers: (b) => {
        b.addCase(loadSession.fulfilled, (s, a) => {
            s.user = a.payload;
            s.status = "ready";
        })
            .addCase(loadSession.rejected, (s) => {
                s.user = null;
                s.status = "ready";
            })
            .addCase(signIn.fulfilled, (s, a) => {
                s.user = a.payload;
                s.status = "ready";
            })
            .addCase(signUp.fulfilled, (s, a) => {
                s.user = a.payload;
                s.status = "ready";
            })
            .addCase(signOut.fulfilled, (s) => {
                s.user = null;
            });
    },
});

export const { setUser } = authSlice.actions;
export default authSlice.reducer;
