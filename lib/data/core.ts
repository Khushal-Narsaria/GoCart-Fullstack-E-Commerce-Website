// Pure domain logic: ids, password hashing, validation and order pricing.
// Runs unchanged in the browser (GitHub Pages store) and in Node (route handlers).

import {
    ApiError,
    type AddressInput,
    type CartLine,
    type CouponInput,
    type CouponRecord,
    type ProductInput,
    type ProductRecord,
    type Quote,
    type QuoteLine,
    type StoreInput,
    type StoreRecord,
} from "./types";

const encoder = new TextEncoder();

function subtle(): SubtleCrypto {
    const c = globalThis.crypto;
    if (!c?.subtle) throw new ApiError("Web Crypto is not available in this environment", 500);
    return c.subtle;
}

export function newId(prefix: string): string {
    const bytes = new Uint8Array(9);
    globalThis.crypto.getRandomValues(bytes);
    const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${prefix}_${Date.now().toString(36)}${rand}`;
}

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** Iterations can be lowered in unit tests through this setter. */
let PBKDF2_ITERATIONS = 120_000;
export function setHashIterations(n: number) {
    PBKDF2_ITERATIONS = n;
}

/** PBKDF2-SHA256 password hash. Used by both the browser store and the server. */
export async function hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }> {
    const saltHex = salt ?? toHex(globalThis.crypto.getRandomValues(new Uint8Array(16)).buffer as ArrayBuffer);
    const key = await subtle().importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await subtle().deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(saltHex), iterations: PBKDF2_ITERATIONS },
        key,
        256,
    );
    return { hash: `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(bits)}`, salt: saltHex };
}

export async function verifyPassword(password: string, salt: string, stored: string): Promise<boolean> {
    const [, iterStr] = stored.split("$");
    const previous = PBKDF2_ITERATIONS;
    PBKDF2_ITERATIONS = Number(iterStr) || previous;
    try {
        const { hash } = await hashPassword(password, salt);
        return timingSafeEqual(hash, stored);
    } finally {
        PBKDF2_ITERATIONS = previous;
    }
}

function timingSafeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

// ---------- validation helpers ----------

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/;

export function normaliseEmail(email: unknown): string {
    const value = String(email ?? "").trim().toLowerCase();
    if (!EMAIL_RE.test(value) || value.length > 120) throw new ApiError("Enter a valid email address");
    return value;
}

function text(value: unknown, field: string, min: number, max: number): string {
    const v = String(value ?? "").trim();
    if (v.length < min) throw new ApiError(`${field} must be at least ${min} characters`);
    if (v.length > max) throw new ApiError(`${field} must be at most ${max} characters`);
    return v;
}

export function validatePassword(password: unknown): string {
    const p = String(password ?? "");
    if (p.length < 8) throw new ApiError("Password must be at least 8 characters");
    if (p.length > 128) throw new ApiError("Password is too long");
    return p;
}

export function validateName(name: unknown): string {
    return text(name, "Name", 2, 60);
}

export function money(n: number): number {
    return Math.round(n * 100) / 100;
}

const IMAGE_RE = /^(\/|https:\/\/|data:image\/(png|jpe?g|webp|gif);base64,)/;
const MAX_IMAGE_LENGTH = 400_000; // ~300 KB once decoded

function validateImage(src: unknown, field: string): string {
    const s = String(src ?? "");
    if (!IMAGE_RE.test(s)) throw new ApiError(`${field} must be an uploaded image or an https URL`);
    if (s.length > MAX_IMAGE_LENGTH) throw new ApiError(`${field} is too large; use an image under 300 KB`);
    return s;
}

export function validateProductInput(input: ProductInput): ProductInput {
    const name = text(input?.name, "Product name", 3, 80);
    const description = text(input?.description, "Description", 20, 2000);
    const mrp = Number(input?.mrp);
    const price = Number(input?.price);
    if (!Number.isFinite(mrp) || mrp <= 0 || mrp > 100_000) throw new ApiError("List price must be between 0.01 and 100000");
    if (!Number.isFinite(price) || price <= 0) throw new ApiError("Offer price must be greater than 0");
    if (price > mrp) throw new ApiError("Offer price cannot be higher than the list price");
    const category = text(input?.category, "Category", 2, 40);
    const images = Array.isArray(input?.images) ? input.images.filter(Boolean) : [];
    if (images.length === 0) throw new ApiError("Add at least one product image");
    if (images.length > 4) throw new ApiError("A product can have at most 4 images");
    return {
        name,
        description,
        mrp: money(mrp),
        price: money(price),
        category,
        images: images.map((img, i) => validateImage(img, `Image ${i + 1}`)),
        inStock: input?.inStock ?? true,
    };
}

export function validateStoreInput(input: StoreInput): StoreInput {
    const username = String(input?.username ?? "").trim().toLowerCase();
    if (!USERNAME_RE.test(username)) {
        throw new ApiError("Username must be 3-30 characters: lowercase letters, numbers and dashes");
    }
    const contact = text(input?.contact, "Contact number", 7, 20);
    if (!/^[+\d][\d\s()-]{6,19}$/.test(contact)) throw new ApiError("Enter a valid contact number");
    return {
        name: text(input?.name, "Store name", 3, 60),
        username,
        description: text(input?.description, "Description", 20, 600),
        email: normaliseEmail(input?.email),
        contact,
        address: text(input?.address, "Address", 8, 200),
        logo: input?.logo ? validateImage(input.logo, "Logo") : "",
    };
}

export function validateAddressInput(input: AddressInput): AddressInput {
    const phone = text(input?.phone, "Phone", 7, 20);
    if (!/^[+\d][\d\s()-]{6,19}$/.test(phone)) throw new ApiError("Enter a valid phone number");
    return {
        name: text(input?.name, "Name", 2, 60),
        email: normaliseEmail(input?.email),
        street: text(input?.street, "Street", 3, 120),
        city: text(input?.city, "City", 2, 60),
        state: text(input?.state, "State", 2, 60),
        zip: text(input?.zip, "ZIP / postal code", 3, 12),
        country: text(input?.country, "Country", 2, 60),
        phone,
    };
}

export function validateCouponInput(input: CouponInput, now = new Date()): CouponInput {
    const code = String(input?.code ?? "").trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(code)) throw new ApiError("Coupon code must be 3-20 letters or digits");
    const discount = Number(input?.discount);
    if (!Number.isInteger(discount) || discount < 1 || discount > 90) throw new ApiError("Discount must be a whole percentage from 1 to 90");
    const expires = new Date(input?.expiresAt);
    if (Number.isNaN(expires.getTime())) throw new ApiError("Enter a valid expiry date");
    if (expires.getTime() <= now.getTime()) throw new ApiError("Expiry date must be in the future");
    return {
        code,
        description: text(input?.description, "Description", 3, 120),
        discount,
        forNewUser: Boolean(input?.forNewUser),
        expiresAt: expires.toISOString(),
    };
}

/**
 * Validate a coupon for a user. `previousOrders` is how many orders the user
 * has already placed (new-user coupons need 0).
 */
export function checkCoupon(coupon: CouponRecord | null | undefined, previousOrders: number, now = new Date()): CouponRecord {
    if (!coupon) throw new ApiError("Coupon not found", 404);
    if (new Date(coupon.expiresAt).getTime() <= now.getTime()) throw new ApiError("This coupon has expired");
    if (coupon.forNewUser && previousOrders > 0) throw new ApiError("This coupon is only for your first order");
    return coupon;
}

export interface PricingContext {
    products: Map<string, ProductRecord>;
    /** Stores that are approved and active, keyed by id. */
    liveStores: Map<string, StoreRecord>;
    coupon: CouponRecord | null;
}

export const FREE_SHIPPING_THRESHOLD = 0; // shipping is free on every order

/**
 * Server-style price calculation: prices always come from the catalogue, never
 * from the client. Unknown, out-of-stock or unlisted-store products are dropped
 * and reported in `unavailable`.
 */
export function priceCart(items: CartLine[], ctx: PricingContext): Quote {
    const lines: QuoteLine[] = [];
    const unavailable: string[] = [];
    const seen = new Set<string>();
    for (const raw of Array.isArray(items) ? items : []) {
        const productId = String(raw?.productId ?? "");
        const quantity = Number(raw?.quantity);
        if (seen.has(productId)) continue;
        seen.add(productId);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
            throw new ApiError("Quantities must be whole numbers between 1 and 20");
        }
        const product = ctx.products.get(productId);
        if (!product || !product.inStock || !ctx.liveStores.has(product.storeId)) {
            unavailable.push(productId);
            continue;
        }
        lines.push({
            productId,
            storeId: product.storeId,
            name: product.name,
            image: product.images[0] ?? "",
            price: product.price,
            quantity,
            lineTotal: money(product.price * quantity),
        });
    }
    const subtotal = money(lines.reduce((s, l) => s + l.lineTotal, 0));
    // Discount is rounded per store so the checkout total equals the sum of the split orders.
    const storeSubtotals = new Map<string, number>();
    for (const l of lines) storeSubtotals.set(l.storeId, (storeSubtotals.get(l.storeId) ?? 0) + l.lineTotal);
    const discount = ctx.coupon
        ? money([...storeSubtotals.values()].reduce((s, st) => s + money((money(st) * ctx.coupon!.discount) / 100), 0))
        : 0;
    const shipping = 0;
    return {
        lines,
        subtotal,
        discount,
        shipping,
        total: money(subtotal - discount + shipping),
        coupon: ctx.coupon ? { code: ctx.coupon.code, discount: ctx.coupon.discount, description: ctx.coupon.description } : null,
        unavailable,
    };
}

/** Split a priced cart into one order per store, distributing the discount. */
export function splitByStore(quote: Quote): { storeId: string; lines: QuoteLine[]; subtotal: number; discount: number; total: number }[] {
    const groups = new Map<string, QuoteLine[]>();
    for (const line of quote.lines) {
        const list = groups.get(line.storeId) ?? [];
        list.push(line);
        groups.set(line.storeId, list);
    }
    const pct = quote.coupon?.discount ?? 0;
    return [...groups.entries()].map(([storeId, lines]) => {
        const subtotal = money(lines.reduce((s, l) => s + l.lineTotal, 0));
        const discount = money((subtotal * pct) / 100);
        return { storeId, lines, subtotal, discount, total: money(subtotal - discount) };
    });
}
