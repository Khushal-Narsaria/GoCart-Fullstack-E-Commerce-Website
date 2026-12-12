// Demo seed used by the browser store and by `npm run db:seed` on the server.
// Everything here is clearly demo data; no figures are presented as real sales.

import { hashPassword, money } from "./core";
import { emptySnapshot, type Snapshot } from "./db";
import type { OrderRecord, ProductRecord, StoreRecord, UserRecord } from "./types";

export const DEMO_ACCOUNTS = [
    { id: "usr_admin", name: "Avery Admin", email: "admin@gearloft.demo", password: "demo-admin-1", role: "admin" },
    { id: "usr_seller", name: "Priya Sound", email: "seller@gearloft.demo", password: "demo-seller-1", role: "seller" },
    { id: "usr_customer", name: "Sam Shopper", email: "shopper@gearloft.demo", password: "demo-shopper-1", role: "customer" },
    { id: "usr_pending", name: "Noah Pending", email: "pending@gearloft.demo", password: "demo-pending-1", role: "seller" },
] as const;

// Owners of the other seeded stores. They can sign in too (password "demo-seller-1").
const OTHER_SELLERS = [
    { id: "usr_lumen", name: "Lena Oak", email: "lumen@gearloft.demo" },
    { id: "usr_kinetic", name: "Kai Motion", email: "kinetic@gearloft.demo" },
];

const T0 = "2026-11-01T09:00:00.000Z";

const stores: StoreRecord[] = [
    {
        id: "sto_pulse", userId: "usr_seller", name: "Pulse Audio", username: "pulse-audio",
        description: "Headphones, earbuds and speakers tuned by people who actually listen. Every pair is tested before it ships.",
        email: "hello@pulse-audio.demo", contact: "+1 415 555 0142", address: "88 Folsom Street, San Francisco, CA",
        logo: "", status: "approved", isActive: true, createdAt: T0, updatedAt: T0,
    },
    {
        id: "sto_lumen", userId: "usr_lumen", name: "Lumen & Oak", username: "lumen-oak",
        description: "Considered pieces for a calmer, smarter home: lighting, cameras, cleaning and projection.",
        email: "studio@lumen-oak.demo", contact: "+1 503 555 0199", address: "12 Alder Lane, Portland, OR",
        logo: "", status: "approved", isActive: true, createdAt: T0, updatedAt: T0,
    },
    {
        id: "sto_kinetic", userId: "usr_kinetic", name: "Kinetic Wear", username: "kinetic-wear",
        description: "Wearables, input devices and play. Gear that keeps up with you from the desk to the trail.",
        email: "team@kinetic-wear.demo", contact: "+1 512 555 0110", address: "401 Congress Ave, Austin, TX",
        logo: "", status: "approved", isActive: true, createdAt: T0, updatedAt: T0,
    },
    {
        id: "sto_pending", userId: "usr_pending", name: "Fernway Cycles", username: "fernway",
        description: "Bike lights, locks and ride computers for city commuters. Application waiting for review.",
        email: "ride@fernway.demo", contact: "+1 206 555 0177", address: "9 Pike Street, Seattle, WA",
        logo: "", status: "pending", isActive: false, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z",
    },
];

type P = [id: number, store: string, name: string, category: string, mrp: number, price: number, description: string];
const PRODUCTS: P[] = [
    [4, "sto_pulse", "Halo Over-Ear Headphones", "Audio", 189, 149, "Plush over-ear headphones with 40 mm drivers, 30-hour battery life and a fold-flat design. Soft protein-leather cushions keep long sessions comfortable."],
    [15, "sto_pulse", "Quiet Pro ANC Headphones", "Audio", 279, 229, "Adaptive active noise cancellation, transparency mode and multipoint Bluetooth. Built for flights, commutes and focused work."],
    [9, "sto_pulse", "Air Pods Studio Earbuds", "Audio", 199, 159, "True-wireless earbuds with a compact charging case, low-latency mode and IPX4 sweat resistance. Up to 24 hours with the case."],
    [5, "sto_pulse", "Trail Portable Speaker", "Audio", 99, 79, "Rugged, waterproof speaker with a carry strap and a glowing accent light. 360-degree sound for the park, the beach or the shower."],
    [8, "sto_pulse", "Cinema 5.1 Home Theater", "Audio", 499, 419, "A slim soundbar, wireless subwoofer and two rear satellites for room-filling surround sound. HDMI eARC and optical in."],
    [2, "sto_lumen", "Orb Smart Speaker", "Smart Home", 99, 69, "A fabric-wrapped smart speaker with a soft light ring. Controls lights, timers and music with your voice."],
    [6, "sto_lumen", "Duo Indoor Security Cameras", "Smart Home", 89, 64, "A pair of pan-and-tilt 2K cameras with night vision, two-way audio and motion alerts. Local microSD recording."],
    [12, "sto_lumen", "Sweep Robot Vacuum", "Smart Home", 399, 299, "LiDAR-mapped robot vacuum with app control, no-go zones and an auto-empty dock. Quiet enough to run while you work."],
    [16, "sto_lumen", "Beam Portable Projector", "Smart Home", 549, 459, "A cylindrical 1080p projector that turns any wall into a 100-inch screen. Auto-focus, keystone correction and built-in streaming."],
    [1, "sto_lumen", "Linen Table Lamp", "Decor", 59, 44, "A warm linen shade on a slim matte-black stem with a brushed metal base. Pairs with any smart bulb."],
    [3, "sto_kinetic", "Pulse Smartwatch (Silver)", "Wearables", 229, 189, "Always-on display, heart-rate and sleep tracking, and two days of battery. Swim-proof to 50 m."],
    [10, "sto_kinetic", "Pulse Smartwatch (Midnight)", "Wearables", 249, 209, "The midnight edition with a sport band, fall detection and on-wrist workout coaching."],
    [13, "sto_kinetic", "Venture GPS Sport Watch", "Wearables", 349, 299, "Multi-band GPS, topographic maps and up to 11 days of battery for runners, hikers and cyclists."],
    [11, "sto_kinetic", "Flow Ergonomic Mouse", "Accessories", 99, 79, "A sculpted wireless mouse with a MagSpeed-style scroll wheel, silent clicks and three-device switching."],
    [7, "sto_kinetic", "Precision Stylus", "Accessories", 129, 89, "Pixel-precise tablet stylus with palm rejection, tilt sensitivity and magnetic charging."],
    [14, "sto_kinetic", "Nova Game Console", "Gaming", 549, 499, "Next-gen console with an ultra-fast SSD, 4K output at up to 120 fps and a haptic wireless controller."],
];

export function seedProducts(): ProductRecord[] {
    return PRODUCTS.map(([n, storeId, name, category, mrp, price, description], i) => {
        const createdAt = new Date(Date.parse(T0) + i * 36e5).toISOString();
        return {
            id: `prd_${String(i + 1).padStart(2, "0")}`,
            storeId, name, category, mrp, price, description,
            images: [`/catalog/product-${n}.webp`],
            inStock: true, createdAt, updatedAt: createdAt,
        };
    });
}

const ADDRESS = {
    id: "adr_demo", name: "Sam Shopper", email: "shopper@gearloft.demo", street: "221 Market Street",
    city: "San Francisco", state: "CA", zip: "94105", country: "United States", phone: "+1 415 555 0101",
};

export async function buildSeed(): Promise<Snapshot> {
    const data = emptySnapshot();
    const users: UserRecord[] = [];
    for (const a of DEMO_ACCOUNTS) {
        const { hash, salt } = await hashPassword(a.password);
        users.push({ id: a.id, name: a.name, email: a.email, role: a.role, passwordHash: hash, passwordSalt: salt, createdAt: T0 });
    }
    for (const s of OTHER_SELLERS) {
        const { hash, salt } = await hashPassword("demo-seller-1");
        users.push({ ...s, role: "seller", passwordHash: hash, passwordSalt: salt, createdAt: T0 });
    }
    data.users = users;
    data.stores = stores.map((s) => ({ ...s }));
    data.products = seedProducts();
    data.addresses = [{ ...ADDRESS, userId: "usr_customer", createdAt: T0 }];
    data.coupons = [
        { id: "WELCOME15", code: "WELCOME15", description: "15% off your first order", discount: 15, forNewUser: true, expiresAt: "2027-12-31T00:00:00.000Z", createdAt: T0 },
        { id: "LOFT10", code: "LOFT10", description: "10% off for everyone", discount: 10, forNewUser: false, expiresAt: "2027-12-31T00:00:00.000Z", createdAt: T0 },
    ];

    // Two delivered demo orders and one in progress, so dashboards have something to show.
    const p = new Map(data.products.map((x) => [x.id, x]));
    const order = (id: string, day: string, status: OrderRecord["status"], lines: [string, number][]): OrderRecord => {
        const items = lines.map(([pid, quantity]) => {
            const prod = p.get(pid)!;
            return { productId: pid, name: prod.name, image: prod.images[0], price: prod.price, quantity };
        });
        const subtotal = money(items.reduce((s, i) => s + i.price * i.quantity, 0));
        return {
            id, checkoutId: `chk_${id}`, userId: "usr_customer", storeId: p.get(lines[0][0])!.storeId, items,
            address: ADDRESS, subtotal, discount: 0, total: subtotal, coupon: null, paymentMethod: "COD",
            isPaid: status === "DELIVERED", status, createdAt: `${day}T14:20:00.000Z`, updatedAt: `${day}T14:20:00.000Z`,
        };
    };
    data.orders = [
        order("ord_demo1", "2026-11-18", "DELIVERED", [["prd_01", 1], ["prd_04", 1]]),
        order("ord_demo2", "2026-11-24", "DELIVERED", [["prd_11", 1]]),
        order("ord_demo3", "2026-12-03", "PROCESSING", [["prd_08", 1]]),
    ];
    data.ratings = [
        { id: "rat_demo1", userId: "usr_customer", productId: "prd_01", orderId: "ord_demo1", rating: 5, review: "Comfortable for a full workday and the battery really does last. Demo review.", createdAt: "2026-11-21T10:00:00.000Z" },
        { id: "rat_demo2", userId: "usr_customer", productId: "prd_04", orderId: "ord_demo1", rating: 4, review: "Loud and clear outdoors; the strap is handy. Demo review.", createdAt: "2026-11-21T10:05:00.000Z" },
        { id: "rat_demo3", userId: "usr_customer", productId: "prd_11", orderId: "ord_demo2", rating: 5, review: "Crisp screen and the sleep tracking is useful. Demo review.", createdAt: "2026-11-27T18:00:00.000Z" },
    ];
    return data;
}
