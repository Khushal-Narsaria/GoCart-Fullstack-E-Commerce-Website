import { describe, expect, it } from "vitest";
import { setHashIterations } from "@/lib/data/core";
import { MemorySession, SnapshotDatabase } from "@/lib/data/db";
import { createHttpApi } from "@/lib/data/http";
import { Marketplace } from "@/lib/data/marketplace";
import { buildSeed } from "@/lib/data/seed";
import { ApiError } from "@/lib/data/types";

setHashIterations(1000);

describe("HTTP client", () => {
    it("proxies calls to /api/rpc/<method>/ and surfaces API errors", async () => {
        const market = new Marketplace(new SnapshotDatabase(await buildSeed()), new MemorySession());
        const calls: string[] = [];
        const fakeFetch = (async (url: string, init: RequestInit) => {
            calls.push(url);
            const method = url.split("/").filter(Boolean).pop() as keyof Marketplace;
            const { args } = JSON.parse(String(init.body));
            try {
                const data = await (market[method] as (...a: unknown[]) => Promise<unknown>).apply(market, args);
                return new Response(JSON.stringify({ data }), { status: 200 });
            } catch (e) {
                const err = e as ApiError;
                return new Response(JSON.stringify({ error: err.message }), { status: err.status ?? 500 });
            }
        }) as unknown as typeof fetch;

        const api = createHttpApi("/base", fakeFetch);
        expect((await api.listProducts({ category: "Audio" })).length).toBe(5);
        expect(calls[0]).toBe("/base/api/rpc/listProducts/");
        await expect(api.adminDashboard()).rejects.toMatchObject({ status: 401, message: "Please sign in first" });
    });
});
