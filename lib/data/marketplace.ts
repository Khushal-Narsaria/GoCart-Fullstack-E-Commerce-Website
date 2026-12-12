// The marketplace service: every business rule and authorisation check lives here.
// It implements `MarketApi` on top of any `Database` + `SessionStore`.

import {
    checkCoupon,
    hashPassword,
    money,
    newId,
    normaliseEmail,
    priceCart,
    splitByStore,
    validateAddressInput,
    validateCouponInput,
    validateName,
    validatePassword,
    validateProductInput,
    validateStoreInput,
    verifyPassword,
} from "./core";
import type { Database, SessionStore } from "./db";
import {
    ApiError,
    ORDER_STATUSES,
    type AddressInput,
    type AdminDashboard,
    type CartLine,
    type CouponInput,
    type MarketApi,
    type OrderRecord,
    type OrderStatus,
    type OrderView,
    type PlaceOrderInput,
    type ProductDetail,
    type ProductInput,
    type ProductQuery,
    type ProductRecord,
    type ProductView,
    type PublicStore,
    type PublicUser,
    type RatingInput,
    type Role,
    type SellerDashboard,
    type SignInInput,
    type SignUpInput,
    type StoreInput,
    type StoreRecord,
    type StoreStatus,
    type UserRecord,
} from "./types";

const now = () => new Date().toISOString();

export function toPublicUser(u: UserRecord): PublicUser {
    return { id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt };
}

const isLive = (s: StoreRecord) => s.status === "approved" && s.isActive;

export class Marketplace implements MarketApi {
    constructor(private db: Database, private session: SessionStore) {}

    // ---------- session helpers ----------

    private async currentUser(): Promise<UserRecord | null> {
        const id = await this.session.getUserId();
        if (!id) return null;
        const user = await this.db.users.get(id);
        if (!user) await this.session.setUserId(null);
        return user;
    }

    private async requireUser(...roles: Role[]): Promise<UserRecord> {
        const user = await this.currentUser();
        if (!user) throw new ApiError("Please sign in first", 401);
        if (roles.length && !roles.includes(user.role)) throw new ApiError("You do not have permission to do that", 403);
        return user;
    }

    private async requireSellerStore(opts: { live?: boolean } = {}): Promise<{ user: UserRecord; store: StoreRecord }> {
        const user = await this.requireUser("seller");
        const store = await this.db.stores.findOne({ userId: user.id });
        if (!store) throw new ApiError("Create a store first", 403);
        if (opts.live !== false && store.status !== "approved") throw new ApiError("Your store is awaiting admin approval", 403);
        return { user, store };
    }

    // ---------- auth ----------

    async me() {
        const u = await this.currentUser();
        return u ? toPublicUser(u) : null;
    }

    async signUp(input: SignUpInput) {
        const name = validateName(input?.name);
        const email = normaliseEmail(input?.email);
        const password = validatePassword(input?.password);
        const role: Role = input?.role === "seller" ? "seller" : "customer";
        if (await this.db.users.findOne({ email })) throw new ApiError("An account with this email already exists", 409);
        const { hash, salt } = await hashPassword(password);
        const user: UserRecord = { id: newId("usr"), name, email, role, passwordHash: hash, passwordSalt: salt, createdAt: now() };
        await this.db.users.insert(user);
        await this.session.setUserId(user.id);
        return toPublicUser(user);
    }

    async signIn(input: SignInInput) {
        const email = String(input?.email ?? "").trim().toLowerCase();
        const user = email ? await this.db.users.findOne({ email }) : null;
        const ok = user ? await verifyPassword(String(input?.password ?? ""), user.passwordSalt, user.passwordHash) : false;
        if (!user || !ok) throw new ApiError("Incorrect email or password", 401);
        await this.session.setUserId(user.id);
        return toPublicUser(user);
    }

    async signOut() {
        await this.session.setUserId(null);
    }

    // ---------- catalogue ----------

    private async liveStoreMap(): Promise<Map<string, StoreRecord>> {
        const stores = await this.db.stores.all();
        return new Map(stores.filter(isLive).map((s) => [s.id, s]));
    }

    private async toViews(products: ProductRecord[], stores: Map<string, StoreRecord>): Promise<ProductView[]> {
        const ratings = await this.db.ratings.all();
        const byProduct = new Map<string, number[]>();
        for (const r of ratings) byProduct.set(r.productId, [...(byProduct.get(r.productId) ?? []), r.rating]);
        return products.flatMap((p) => {
            const s = stores.get(p.storeId);
            if (!s) return [];
            const rs = byProduct.get(p.id) ?? [];
            return [{
                ...p,
                store: { id: s.id, name: s.name, username: s.username, logo: s.logo },
                ratingCount: rs.length,
                ratingAverage: rs.length ? Math.round((rs.reduce((a, b) => a + b, 0) / rs.length) * 10) / 10 : 0,
            }];
        });
    }

    async listProducts(query: ProductQuery = {}) {
        const stores = await this.liveStoreMap();
        let products = (await this.db.products.all()).filter((p) => stores.has(p.storeId));
        if (query.storeUsername) {
            const store = [...stores.values()].find((s) => s.username === query.storeUsername);
            products = store ? products.filter((p) => p.storeId === store.id) : [];
        }
        if (query.category) products = products.filter((p) => p.category === query.category);
        if (query.search) {
            const q = query.search.trim().toLowerCase();
            products = products.filter((p) => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(q));
        }
        products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        return this.toViews(products, stores);
    }

    async getProduct(id: string): Promise<ProductDetail | null> {
        const product = await this.db.products.get(String(id));
        if (!product) return null;
        const stores = await this.liveStoreMap();
        const [view] = await this.toViews([product], stores);
        if (!view) return null;
        const ratings = await this.db.ratings.all({ productId: product.id });
        const users = new Map((await this.db.users.all()).map((u) => [u.id, u]));
        return {
            ...view,
            reviews: ratings
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((r) => ({
                    id: r.id,
                    rating: r.rating,
                    review: r.review,
                    userName: users.get(r.userId)?.name ?? "Former customer",
                    createdAt: r.createdAt,
                    productId: product.id,
                    productName: product.name,
                })),
        };
    }

    async getStore(username: string): Promise<PublicStore | null> {
        const store = await this.db.stores.findOne({ username: String(username).toLowerCase() });
        if (!store || !isLive(store)) return null;
        const { id, name, logo, description, email, address, createdAt } = store;
        return { id, name, username: store.username, logo, description, email, address, createdAt };
    }

    // ---------- customer ----------

    async listAddresses() {
        const user = await this.requireUser();
        return (await this.db.addresses.all({ userId: user.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    async addAddress(input: AddressInput) {
        const user = await this.requireUser();
        const clean = validateAddressInput(input);
        return this.db.addresses.insert({ id: newId("adr"), userId: user.id, ...clean, createdAt: now() });
    }

    private async resolveCoupon(code: string | undefined, user: UserRecord | null) {
        const c = String(code ?? "").trim().toUpperCase();
        if (!c) return null;
        if (!user) throw new ApiError("Sign in to use a coupon", 401);
        const coupon = await this.db.coupons.get(c);
        const previous = (await this.db.orders.all({ userId: user.id })).length;
        return checkCoupon(coupon, previous);
    }

    async quote(items: CartLine[], couponCode?: string) {
        const user = await this.currentUser();
        const coupon = await this.resolveCoupon(couponCode, user);
        const products = new Map((await this.db.products.all()).map((p) => [p.id, p]));
        return priceCart(items, { products, liveStores: await this.liveStoreMap(), coupon });
    }

    async placeOrder(input: PlaceOrderInput) {
        const user = await this.requireUser();
        if (input?.paymentMethod && input.paymentMethod !== "COD") throw new ApiError("Only cash on delivery is available");
        const address = await this.db.addresses.get(String(input?.addressId ?? ""));
        if (!address || address.userId !== user.id) throw new ApiError("Choose a delivery address");
        const quote = await this.quote(input?.items ?? [], input?.couponCode);
        if (quote.unavailable.length) throw new ApiError("Some items are no longer available. Review your cart and try again.", 409);
        if (quote.lines.length === 0) throw new ApiError("Your cart is empty");
        const checkoutId = newId("chk");
        const { userId: _u, createdAt: _c, ...addressSnapshot } = address;
        const created: OrderRecord[] = [];
        for (const group of splitByStore(quote)) {
            const order: OrderRecord = {
                id: newId("ord"),
                checkoutId,
                userId: user.id,
                storeId: group.storeId,
                items: group.lines.map(({ productId, name, image, price, quantity }) => ({ productId, name, image, price, quantity })),
                address: addressSnapshot,
                subtotal: group.subtotal,
                discount: group.discount,
                total: group.total,
                coupon: quote.coupon ? { code: quote.coupon.code, discount: quote.coupon.discount } : null,
                paymentMethod: "COD",
                isPaid: false,
                status: "ORDER_PLACED",
                createdAt: now(),
                updatedAt: now(),
            };
            created.push(await this.db.orders.insert(order));
        }
        return this.toOrderViews(created, user.id);
    }

    private async toOrderViews(orders: OrderRecord[], viewerId: string): Promise<OrderView[]> {
        const stores = new Map((await this.db.stores.all()).map((s) => [s.id, s]));
        const users = new Map((await this.db.users.all()).map((u) => [u.id, u]));
        const ratings = await this.db.ratings.all({ userId: viewerId });
        return orders
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((o) => {
                const customer = users.get(o.userId);
                return {
                    ...o,
                    storeName: stores.get(o.storeId)?.name ?? "Closed store",
                    customer: customer ? { name: customer.name, email: customer.email } : null,
                    ratedProductIds: ratings.filter((r) => r.orderId === o.id).map((r) => r.productId),
                };
            });
    }

    async myOrders() {
        const user = await this.requireUser();
        return this.toOrderViews(await this.db.orders.all({ userId: user.id }), user.id);
    }

    async rateProduct(input: RatingInput) {
        const user = await this.requireUser();
        const order = await this.db.orders.get(String(input?.orderId ?? ""));
        if (!order || order.userId !== user.id) throw new ApiError("Order not found", 404);
        if (order.status !== "DELIVERED") throw new ApiError("You can review a product once it has been delivered");
        if (!order.items.some((i) => i.productId === input.productId)) throw new ApiError("That product is not in this order");
        const rating = Number(input?.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError("Choose a rating from 1 to 5 stars");
        const review = String(input?.review ?? "").trim();
        if (review.length < 5 || review.length > 1000) throw new ApiError("Write a review of 5 to 1000 characters");
        if (await this.db.ratings.findOne({ userId: user.id, orderId: order.id, productId: input.productId })) {
            throw new ApiError("You have already reviewed this product for this order", 409);
        }
        return this.db.ratings.insert({ id: newId("rat"), userId: user.id, productId: input.productId, orderId: order.id, rating, review, createdAt: now() });
    }

    async subscribe(email: string) {
        const clean = normaliseEmail(email);
        if (await this.db.subscribers.findOne({ email: clean })) return { alreadySubscribed: true };
        await this.db.subscribers.insert({ id: newId("sub"), email: clean, createdAt: now() });
        return { alreadySubscribed: false };
    }

    // ---------- seller ----------

    async myStore() {
        const user = await this.requireUser();
        return this.db.stores.findOne({ userId: user.id });
    }

    async createStore(input: StoreInput) {
        const user = await this.requireUser("customer", "seller");
        const clean = validateStoreInput(input);
        const existing = await this.db.stores.findOne({ userId: user.id });
        if (existing && existing.status !== "rejected") throw new ApiError("You have already submitted a store", 409);
        const taken = await this.db.stores.findOne({ username: clean.username });
        if (taken && taken.id !== existing?.id) throw new ApiError("That store username is taken", 409);
        if (user.role === "customer") await this.db.users.update(user.id, { role: "seller" });
        const fields = { ...clean, logo: clean.logo || "", status: "pending" as const, isActive: false, updatedAt: now() };
        if (existing) return this.db.stores.update(existing.id, fields); // re-apply after rejection
        return this.db.stores.insert({ id: newId("sto"), userId: user.id, ...fields, createdAt: now() });
    }

    async listMyProducts() {
        const { store } = await this.requireSellerStore();
        return (await this.db.products.all({ storeId: store.id })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    async createProduct(input: ProductInput) {
        const { store } = await this.requireSellerStore();
        const clean = validateProductInput(input);
        return this.db.products.insert({ id: newId("prd"), storeId: store.id, ...clean, inStock: clean.inStock ?? true, createdAt: now(), updatedAt: now() });
    }

    private async ownProduct(id: string) {
        const { store } = await this.requireSellerStore();
        const product = await this.db.products.get(String(id));
        if (!product || product.storeId !== store.id) throw new ApiError("Product not found", 404);
        return product;
    }

    async updateProduct(id: string, input: ProductInput) {
        const product = await this.ownProduct(id);
        const clean = validateProductInput({ ...input, inStock: input?.inStock ?? product.inStock });
        return this.db.products.update(product.id, { ...clean, inStock: clean.inStock ?? product.inStock, updatedAt: now() });
    }

    async toggleStock(id: string) {
        const product = await this.ownProduct(id);
        return this.db.products.update(product.id, { inStock: !product.inStock, updatedAt: now() });
    }

    async deleteProduct(id: string) {
        const product = await this.ownProduct(id);
        await this.db.products.remove(product.id);
    }

    async listStoreOrders() {
        const { user, store } = await this.requireSellerStore();
        return this.toOrderViews(await this.db.orders.all({ storeId: store.id }), user.id);
    }

    async updateOrderStatus(id: string, status: OrderStatus) {
        const { user, store } = await this.requireSellerStore();
        if (!ORDER_STATUSES.includes(status)) throw new ApiError("Unknown order status");
        const order = await this.db.orders.get(String(id));
        if (!order || order.storeId !== store.id) throw new ApiError("Order not found", 404);
        if (order.status === "DELIVERED" || order.status === "CANCELLED") throw new ApiError("This order is already closed");
        const updated = await this.db.orders.update(order.id, {
            status,
            // Cash on delivery is collected when the parcel arrives.
            isPaid: status === "DELIVERED" ? true : order.isPaid,
            updatedAt: now(),
        });
        return (await this.toOrderViews([updated], user.id))[0];
    }

    async sellerDashboard(): Promise<SellerDashboard> {
        const { store } = await this.requireSellerStore();
        const products = await this.db.products.all({ storeId: store.id });
        const orders = (await this.db.orders.all({ storeId: store.id })).filter((o) => o.status !== "CANCELLED");
        const ids = new Set(products.map((p) => p.id));
        const names = new Map(products.map((p) => [p.id, p.name]));
        const users = new Map((await this.db.users.all()).map((u) => [u.id, u]));
        const reviews = (await this.db.ratings.all())
            .filter((r) => ids.has(r.productId))
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((r) => ({
                id: r.id, rating: r.rating, review: r.review, createdAt: r.createdAt,
                userName: users.get(r.userId)?.name ?? "Former customer",
                productId: r.productId, productName: names.get(r.productId) ?? "",
            }));
        return {
            totalProducts: products.length,
            totalEarnings: money(orders.filter((o) => o.isPaid).reduce((s, o) => s + o.total, 0)),
            totalOrders: orders.length,
            openOrders: orders.filter((o) => o.status !== "DELIVERED").length,
            reviews,
        };
    }

    // ---------- admin ----------

    async adminDashboard(): Promise<AdminDashboard> {
        await this.requireUser("admin");
        const [products, orders, stores, users, subscribers] = await Promise.all([
            this.db.products.all(), this.db.orders.all(), this.db.stores.all(), this.db.users.all(), this.db.subscribers.all(),
        ]);
        const counted = orders.filter((o) => o.status !== "CANCELLED");
        const byDay = new Map<string, { orders: number; revenue: number }>();
        for (const o of counted) {
            const day = o.createdAt.slice(0, 10);
            const d = byDay.get(day) ?? { orders: 0, revenue: 0 };
            d.orders += 1;
            d.revenue = money(d.revenue + o.total);
            byDay.set(day, d);
        }
        return {
            products: products.length,
            revenue: money(counted.reduce((s, o) => s + o.total, 0)),
            orders: counted.length,
            stores: stores.filter(isLive).length,
            pendingStores: stores.filter((s) => s.status === "pending").length,
            customers: users.filter((u) => u.role === "customer").length,
            subscribers: subscribers.length,
            ordersByDay: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, d]) => ({ date, ...d })),
        };
    }

    async listStores(status?: StoreStatus) {
        await this.requireUser("admin");
        const users = new Map((await this.db.users.all()).map((u) => [u.id, u]));
        const stores = await this.db.stores.all(status ? { status } : undefined);
        return stores
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .map((s) => {
                const u = users.get(s.userId);
                return { ...s, owner: u ? { name: u.name, email: u.email } : null };
            });
    }

    async setStoreStatus(id: string, status: "approved" | "rejected") {
        await this.requireUser("admin");
        if (status !== "approved" && status !== "rejected") throw new ApiError("Unknown store status");
        const store = await this.db.stores.get(String(id));
        if (!store) throw new ApiError("Store not found", 404);
        return this.db.stores.update(store.id, { status, isActive: status === "approved", updatedAt: now() });
    }

    async toggleStoreActive(id: string) {
        await this.requireUser("admin");
        const store = await this.db.stores.get(String(id));
        if (!store) throw new ApiError("Store not found", 404);
        if (store.status !== "approved") throw new ApiError("Only approved stores can be activated");
        return this.db.stores.update(store.id, { isActive: !store.isActive, updatedAt: now() });
    }

    async listCoupons() {
        await this.requireUser("admin");
        return (await this.db.coupons.all()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    async createCoupon(input: CouponInput) {
        await this.requireUser("admin");
        const clean = validateCouponInput(input);
        if (await this.db.coupons.get(clean.code)) throw new ApiError("A coupon with this code already exists", 409);
        return this.db.coupons.insert({ id: clean.code, ...clean, createdAt: now() });
    }

    async deleteCoupon(code: string) {
        await this.requireUser("admin");
        const c = String(code ?? "").toUpperCase();
        if (!(await this.db.coupons.get(c))) throw new ApiError("Coupon not found", 404);
        await this.db.coupons.remove(c);
    }
}
