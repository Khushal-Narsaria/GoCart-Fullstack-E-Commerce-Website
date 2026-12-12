// Client for server mode: every MarketApi call becomes POST /api/rpc/<method>.

import { API_METHODS, ApiError, type MarketApi } from "./types";

export function createHttpApi(baseUrl = "", fetchImpl: typeof fetch = (...a) => fetch(...a)): MarketApi {
    const api = {} as Record<string, (...args: unknown[]) => Promise<unknown>>;
    for (const method of API_METHODS) {
        api[method] = async (...args: unknown[]) => {
            const res = await fetchImpl(`${baseUrl}/api/rpc/${method}/` /* trailingSlash: true */, {
                method: "POST",
                headers: { "content-type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify({ args }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) throw new ApiError(body?.error ?? `Request failed (${res.status})`, res.status);
            return body.data;
        };
    }
    return api as unknown as MarketApi;
}
