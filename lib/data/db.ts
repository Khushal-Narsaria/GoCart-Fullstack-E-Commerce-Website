// Storage abstraction. `Marketplace` depends only on these interfaces, so the
// same business logic runs on a browser store (localStorage) and on Prisma.

import type {
    AddressRecord,
    CouponRecord,
    OrderRecord,
    ProductRecord,
    RatingRecord,
    StoreRecord,
    SubscriberRecord,
    UserRecord,
} from "./types";

export interface Row {
    id: string;
}

export interface Table<T extends Row> {
    all(where?: Partial<T>): Promise<T[]>;
    get(id: string): Promise<T | null>;
    findOne(where: Partial<T>): Promise<T | null>;
    insert(row: T): Promise<T>;
    update(id: string, patch: Partial<T>): Promise<T>;
    remove(id: string): Promise<void>;
}

export interface Database {
    users: Table<UserRecord>;
    stores: Table<StoreRecord>;
    products: Table<ProductRecord>;
    addresses: Table<AddressRecord>;
    coupons: Table<CouponRecord>;
    orders: Table<OrderRecord>;
    ratings: Table<RatingRecord>;
    subscribers: Table<SubscriberRecord>;
}

/** Holds the id of the signed-in user (localStorage in the browser, a signed cookie on the server). */
export interface SessionStore {
    getUserId(): Promise<string | null>;
    setUserId(id: string | null): Promise<void>;
}

export type Snapshot = { [K in keyof Database]: Database[K] extends Table<infer T> ? T[] : never };

export const TABLE_NAMES: (keyof Database)[] = [
    "users", "stores", "products", "addresses", "coupons", "orders", "ratings", "subscribers",
];

export function emptySnapshot(): Snapshot {
    return { users: [], stores: [], products: [], addresses: [], coupons: [], orders: [], ratings: [], subscribers: [] };
}

const matches = <T extends Row>(row: T, where?: Partial<T>) =>
    !where || Object.entries(where).every(([k, v]) => v === undefined || (row as Record<string, unknown>)[k] === v);

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

class SnapshotTable<T extends Row> implements Table<T> {
    constructor(private rows: () => T[], private commit: () => void) {}
    async all(where?: Partial<T>) {
        return this.rows().filter((r) => matches(r, where)).map(clone);
    }
    async get(id: string) {
        const r = this.rows().find((x) => x.id === id);
        return r ? clone(r) : null;
    }
    async findOne(where: Partial<T>) {
        const r = this.rows().find((x) => matches(x, where));
        return r ? clone(r) : null;
    }
    async insert(row: T) {
        if (this.rows().some((x) => x.id === row.id)) throw new Error(`Duplicate id ${row.id}`);
        this.rows().push(clone(row));
        this.commit();
        return clone(row);
    }
    async update(id: string, patch: Partial<T>) {
        const r = this.rows().find((x) => x.id === id);
        if (!r) throw new Error(`Row ${id} not found`);
        Object.assign(r, clone(patch), { id });
        this.commit();
        return clone(r);
    }
    async remove(id: string) {
        const list = this.rows();
        const i = list.findIndex((x) => x.id === id);
        if (i >= 0) list.splice(i, 1);
        this.commit();
    }
}

/** In-memory database built from a snapshot; `onCommit` persists it. */
export class SnapshotDatabase implements Database {
    users; stores; products; addresses; coupons; orders; ratings; subscribers;
    constructor(public data: Snapshot = emptySnapshot(), onCommit: (data: Snapshot) => void = () => {}) {
        const commit = () => onCommit(this.data);
        const t = <K extends keyof Snapshot>(k: K) => new SnapshotTable(() => this.data[k] as unknown as Row[], commit);
        this.users = t("users") as unknown as Table<UserRecord>;
        this.stores = t("stores") as unknown as Table<StoreRecord>;
        this.products = t("products") as unknown as Table<ProductRecord>;
        this.addresses = t("addresses") as unknown as Table<AddressRecord>;
        this.coupons = t("coupons") as unknown as Table<CouponRecord>;
        this.orders = t("orders") as unknown as Table<OrderRecord>;
        this.ratings = t("ratings") as unknown as Table<RatingRecord>;
        this.subscribers = t("subscribers") as unknown as Table<SubscriberRecord>;
    }
}

export class MemorySession implements SessionStore {
    constructor(private id: string | null = null) {}
    async getUserId() {
        return this.id;
    }
    async setUserId(id: string | null) {
        this.id = id;
    }
}
