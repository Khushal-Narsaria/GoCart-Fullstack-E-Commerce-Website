// Server-mode API. Only compiled when DEPLOY_TARGET=server (see next.config.mjs):
// the static GitHub Pages export cannot contain route handlers.

import { NextResponse, type NextRequest } from "next/server";
import { Marketplace } from "@/lib/data/marketplace";
import { API_METHODS, ApiError, type MarketApi } from "@/lib/data/types";
import { createPrismaDatabase } from "@/lib/server/prismaDb";
import { COOKIE_NAME, CookieSession, decodeSession } from "@/lib/server/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ method: string }> }) {
    const { method } = await ctx.params;
    if (!API_METHODS.includes(method as keyof MarketApi)) {
        return NextResponse.json({ error: "Unknown method" }, { status: 404 });
    }
    // Same-origin check for state-changing requests (CSRF defence alongside SameSite=Lax).
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin) {
        return NextResponse.json({ error: "Cross-origin request blocked" }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const args = Array.isArray(body?.args) ? body.args : [];
    const session = new CookieSession(await decodeSession(req.cookies.get(COOKIE_NAME)?.value));
    const market = new Marketplace(createPrismaDatabase(), session);

    let res: NextResponse;
    try {
        const fn = market[method as keyof MarketApi] as (...a: unknown[]) => Promise<unknown>;
        const data = await fn.apply(market, args);
        res = NextResponse.json({ data: data ?? null });
    } catch (e) {
        if (e instanceof ApiError) {
            res = NextResponse.json({ error: e.message }, { status: e.status });
        } else {
            console.error(`[rpc:${method}]`, e);
            res = NextResponse.json({ error: "Server error" }, { status: 500 });
        }
    }
    const cookie = session.cookieHeader(req.nextUrl.protocol === "https:");
    if (cookie) res.headers.append("set-cookie", cookie);
    return res;
}
