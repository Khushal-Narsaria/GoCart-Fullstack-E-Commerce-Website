// Seeds the server-mode database with the same demo data as the browser store.
// Usage: npm run db:seed   (refuses to run if users already exist)

import { createPrismaDatabase, getPrisma } from "../lib/server/prismaDb";
import { buildSeed } from "../lib/data/seed";
import { TABLE_NAMES } from "../lib/data/db";

async function main() {
    const prisma = getPrisma();
    if ((await prisma.user.count()) > 0) {
        console.log("Database already has users; skipping seed.");
        return;
    }
    const db = createPrismaDatabase(prisma);
    const data = await buildSeed();
    for (const table of TABLE_NAMES) {
        for (const row of data[table] as { id: string }[]) {
            await (db[table] as unknown as { insert(r: unknown): Promise<unknown> }).insert(row);
        }
        console.log(`seeded ${table}: ${data[table].length}`);
    }
    await prisma.$disconnect();
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
