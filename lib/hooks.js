'use client'
import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage, getApi } from "./api";

/** Run `fn(api)` on mount / when deps change. Returns { data, error, loading, reload, setData }. */
export function useApiQuery(fn, deps = []) {
    const [state, setState] = useState({ data: null, error: null, loading: true });
    const fnRef = useRef(fn);
    fnRef.current = fn;
    const run = useCallback(async () => {
        setState((s) => ({ ...s, loading: true, error: null }));
        try {
            const data = await fnRef.current(await getApi());
            setState({ data, error: null, loading: false });
        } catch (e) {
            setState({ data: null, error: errorMessage(e), loading: false });
        }
    }, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { run(); }, deps);
    const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater })), []);
    return { ...state, reload: run, setData };
}

export const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "$";
export function formatMoney(n) {
    return `${currency}${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
export function formatDate(iso, opts = { month: "short", day: "numeric", year: "numeric" }) {
    return new Date(iso).toLocaleDateString("en-US", opts);
}

/** Read an image file, scale it down and return a compact data URL. */
export async function fileToDataUrl(file, maxSide = 900) {
    if (!file.type.startsWith("image/")) throw new Error("Choose an image file");
    if (file.size > 8 * 1024 * 1024) throw new Error("Images must be under 8 MB");
    const url = URL.createObjectURL(file);
    try {
        const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = () => reject(new Error("That image could not be read"));
            i.src = url;
        });
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL("image/webp", 0.82);
    } finally {
        URL.revokeObjectURL(url);
    }
}

export const STATUS_LABEL = {
    ORDER_PLACED: "Placed",
    PROCESSING: "Processing",
    SHIPPED: "Shipped",
    DELIVERED: "Delivered",
    CANCELLED: "Cancelled",
};
