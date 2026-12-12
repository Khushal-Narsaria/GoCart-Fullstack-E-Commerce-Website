// Signed, httpOnly session cookie for server mode: "<userId>.<expiresMs>.<hmac>".

import type { SessionStore } from "../data/db";

export const COOKIE_NAME = "gearloft_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function secret(): string {
    const s = process.env.SESSION_SECRET;
    if (s && s.length >= 32) return s;
    if (process.env.NODE_ENV === "production") {
        throw new Error("SESSION_SECRET must be set (32+ characters) in production");
    }
    return "dev-only-session-secret-change-me-0123456789";
}

async function sign(value: string): Promise<string> {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, enc.encode(value));
    return Buffer.from(sig).toString("base64url");
}

export async function encodeSession(userId: string, now = Date.now()): Promise<string> {
    const payload = `${userId}.${now + MAX_AGE_SECONDS * 1000}`;
    return `${payload}.${await sign(payload)}`;
}

export async function decodeSession(token: string | undefined, now = Date.now()): Promise<string | null> {
    if (!token) return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [userId, exp, sig] = parts;
    if (Number(exp) < now) return null;
    const expected = await sign(`${userId}.${exp}`);
    if (expected.length !== sig.length) return null;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0 ? userId : null;
}

/** Session bound to one request; records a cookie change for the response. */
export class CookieSession implements SessionStore {
    pending: { value: string | null } | null = null;
    constructor(private userId: string | null) {}
    async getUserId() {
        return this.userId;
    }
    async setUserId(id: string | null) {
        this.userId = id;
        this.pending = { value: id ? await encodeSession(id) : null };
    }
    cookieHeader(secure: boolean): string | null {
        if (!this.pending) return null;
        const base = `${COOKIE_NAME}=${this.pending.value ?? ""}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
        return this.pending.value ? `${base}; Max-Age=${MAX_AGE_SECONDS}` : `${base}; Max-Age=0`;
    }
}
