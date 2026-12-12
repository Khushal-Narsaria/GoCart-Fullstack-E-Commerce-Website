// Browser implementation: the marketplace runs entirely in the visitor's browser
// and persists to localStorage. Used on GitHub Pages, where there is no server.

import { emptySnapshot, SnapshotDatabase, TABLE_NAMES, type SessionStore, type Snapshot } from "./db";
import { Marketplace } from "./marketplace";
import { buildSeed } from "./seed";
import type { MarketApi } from "./types";

export const DB_KEY = "gearloft:db:v1";
export const SESSION_KEY = "gearloft:session:v1";

export interface KeyValueStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

class StorageSession implements SessionStore {
    constructor(private storage: KeyValueStorage) {}
    async getUserId() {
        return this.storage.getItem(SESSION_KEY);
    }
    async setUserId(id: string | null) {
        if (id) this.storage.setItem(SESSION_KEY, id);
        else this.storage.removeItem(SESSION_KEY);
    }
}

function load(storage: KeyValueStorage): Snapshot | null {
    try {
        const raw = storage.getItem(DB_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        const snap = emptySnapshot();
        for (const k of TABLE_NAMES) if (Array.isArray(parsed[k])) (snap[k] as unknown[]) = parsed[k];
        return snap;
    } catch {
        return null;
    }
}

/** Create a browser-backed MarketApi. Seeds the demo catalogue on first use. */
export async function createLocalApi(storage: KeyValueStorage): Promise<MarketApi> {
    let data = load(storage);
    if (!data) {
        data = await buildSeed();
        storage.setItem(DB_KEY, JSON.stringify(data));
    }
    const db = new SnapshotDatabase(data, (snap) => {
        try {
            storage.setItem(DB_KEY, JSON.stringify(snap));
        } catch {
            throw new Error("Browser storage is full. Use smaller images or reset the demo data.");
        }
    });
    return new Marketplace(db, new StorageSession(storage));
}

/** Wipe the browser store; the demo seed is rebuilt on next load. */
export function resetLocalData(storage: KeyValueStorage) {
    storage.removeItem(DB_KEY);
    storage.removeItem(SESSION_KEY);
}
