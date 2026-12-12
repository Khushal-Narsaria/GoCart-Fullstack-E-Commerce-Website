// Picks the data layer: the browser store on static hosting (default) or the
// Next route handlers when NEXT_PUBLIC_DATA_MODE=server.

import { createHttpApi } from "./data/http";
import { createLocalApi } from "./data/local";
import type { MarketApi } from "./data/types";

export const DATA_MODE: "local" | "server" = process.env.NEXT_PUBLIC_DATA_MODE === "server" ? "server" : "local";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

let apiPromise: Promise<MarketApi> | null = null;

export function getApi(): Promise<MarketApi> {
    if (!apiPromise) {
        apiPromise = DATA_MODE === "server"
            ? Promise.resolve(createHttpApi(BASE_PATH))
            : createLocalApi(window.localStorage);
    }
    return apiPromise;
}

/** Resolve a stored image path against the deployment base path. */
export function asset(src: string | undefined | null): string {
    if (!src) return "";
    if (src.startsWith("/") && !src.startsWith("//")) return `${BASE_PATH}${src}`;
    return src;
}

export function errorMessage(e: unknown): string {
    return e instanceof Error ? e.message : "Something went wrong";
}
