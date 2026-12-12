// Prisma implementation of the storage interface (server mode only).

import { PrismaClient } from "@prisma/client";
import type { Database, Row, Table } from "../data/db";

type Delegate = {
    findMany(args?: unknown): Promise<Record<string, unknown>[]>;
    findUnique(args: unknown): Promise<Record<string, unknown> | null>;
    findFirst(args: unknown): Promise<Record<string, unknown> | null>;
    create(args: unknown): Promise<Record<string, unknown>>;
    update(args: unknown): Promise<Record<string, unknown>>;
    delete(args: unknown): Promise<unknown>;
};

class PrismaTable<T extends Row> implements Table<T> {
    constructor(private model: Delegate, private jsonFields: string[] = []) {}

    private encode(row: Partial<T>): Record<string, unknown> {
        const out: Record<string, unknown> = { ...row };
        for (const f of this.jsonFields) {
            if (f in out) out[f] = out[f] === null || out[f] === undefined ? null : JSON.stringify(out[f]);
        }
        return out;
    }
    private decode(row: Record<string, unknown> | null): T | null {
        if (!row) return null;
        const out: Record<string, unknown> = { ...row };
        for (const f of this.jsonFields) out[f] = typeof out[f] === "string" ? JSON.parse(out[f] as string) : null;
        return out as T;
    }
    private where(where?: Partial<T>) {
        if (!where) return undefined;
        // JSON columns are never used as filters.
        return Object.fromEntries(Object.entries(where).filter(([, v]) => v !== undefined));
    }

    async all(where?: Partial<T>) {
        const rows = await this.model.findMany({ where: this.where(where) });
        return rows.map((r) => this.decode(r) as T);
    }
    async get(id: string) {
        return this.decode(await this.model.findUnique({ where: { id } }));
    }
    async findOne(where: Partial<T>) {
        return this.decode(await this.model.findFirst({ where: this.where(where) }));
    }
    async insert(row: T) {
        return this.decode(await this.model.create({ data: this.encode(row) })) as T;
    }
    async update(id: string, patch: Partial<T>) {
        const { id: _ignored, ...rest } = patch as Record<string, unknown>;
        return this.decode(await this.model.update({ where: { id }, data: this.encode(rest as Partial<T>) })) as T;
    }
    async remove(id: string) {
        await this.model.delete({ where: { id } });
    }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export function getPrisma(): PrismaClient {
    if (!globalForPrisma.prisma) globalForPrisma.prisma = new PrismaClient();
    return globalForPrisma.prisma;
}

export function createPrismaDatabase(prisma: PrismaClient = getPrisma()): Database {
    const d = (m: unknown) => m as Delegate;
    return {
        users: new PrismaTable(d(prisma.user)),
        stores: new PrismaTable(d(prisma.store)),
        products: new PrismaTable(d(prisma.product), ["images"]),
        addresses: new PrismaTable(d(prisma.address)),
        coupons: new PrismaTable(d(prisma.coupon)),
        orders: new PrismaTable(d(prisma.order), ["items", "address", "coupon"]),
        ratings: new PrismaTable(d(prisma.rating)),
        subscribers: new PrismaTable(d(prisma.subscriber)),
    };
}
