import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import cartReducer from "./features/cartSlice";
import productReducer from "./features/productSlice";
import authReducer from "./features/authSlice";
import type { MarketApi } from "./data/types";

export const makeStore = (getApi: () => Promise<MarketApi>) =>
    configureStore({
        reducer: { cart: cartReducer, product: productReducer, auth: authReducer },
        middleware: (gdm) => gdm({ thunk: { extraArgument: { getApi } } }),
    });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
