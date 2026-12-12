'use client'
import Link from "next/link";
import { ArrowRightIcon, BadgeCheckIcon, CalculatorIcon, HeadphonesIcon, HomeIcon, Gamepad2Icon, KeyboardIcon, LampIcon, TruckIcon, WatchIcon } from "lucide-react";
import { useAppSelector } from "@/lib/store";
import { asset } from "@/lib/api";
import { ProductGrid } from "@/components/ProductCard";
import Newsletter from "@/components/Newsletter";
import { ButtonLink, ErrorState } from "@/components/ui";

const categoryIcons = { Audio: HeadphonesIcon, Wearables: WatchIcon, "Smart Home": HomeIcon, Accessories: KeyboardIcon, Gaming: Gamepad2Icon, Decor: LampIcon };

function Section({ title, text, href, children }) {
    return (
        <section className="mt-20" aria-labelledby={`${title}-h`}>
            <div className="mb-7 flex items-end justify-between gap-4">
                <div>
                    <h2 id={`${title}-h`} className="text-2xl font-semibold sm:text-3xl">{title}</h2>
                    {text && <p className="mt-1 text-sm text-muted">{text}</p>}
                </div>
                {href && <Link href={href} className="flex items-center gap-1 text-sm text-accent hover:text-accent-strong">View all <ArrowRightIcon size={14} aria-hidden="true" /></Link>}
            </div>
            {children}
        </section>
    );
}

export default function Home() {
    const { list, status, error } = useAppSelector((s) => s.product);
    const loading = status === "idle" || status === "loading";
    const stores = new Set(list.map((p) => p.store.id)).size;
    const categories = [...new Set(list.map((p) => p.category))];
    const latest = list.slice(0, 4);
    const topRated = [...list].sort((a, b) => b.ratingAverage - a.ratingAverage || b.ratingCount - a.ratingCount).slice(0, 4);

    return (
        <div className="pt-8">
            {/* Hero bento */}
            <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]" aria-labelledby="hero-title">
                <div className="card grain relative flex min-h-[420px] flex-col justify-between overflow-hidden p-7 sm:p-12">
                    <div className="relative z-10 max-w-lg animate-rise">
                        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs text-muted">
                            <BadgeCheckIcon size={14} className="text-accent" aria-hidden="true" /> Every store is reviewed before it sells
                        </p>
                        <h1 id="hero-title" className="text-4xl font-semibold leading-[1.05] sm:text-6xl">
                            Considered tech from <span className="text-accent">independent</span> sellers.
                        </h1>
                        <p className="mt-5 max-w-md text-muted">One cart across many shops. Prices are checked at checkout, coupons are validated on the spot, and every order is tracked by its seller.</p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <ButtonLink href="/shop" size="lg">Browse the shop <ArrowRightIcon size={16} aria-hidden="true" /></ButtonLink>
                            <ButtonLink href="/create-store" size="lg" variant="secondary">Open a store</ButtonLink>
                        </div>
                    </div>
                    <img src={asset("/catalog/hero-model.webp")} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-2 right-0 hidden w-[42%] max-w-sm opacity-90 md:block" />
                    <p className="relative z-10 mt-10 text-sm text-subtle">
                        {loading ? "Loading catalogue…" : `${list.length} products from ${stores} verified stores`}
                    </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
                    {[
                        { title: "Studio-grade audio", text: "Headphones, earbuds & speakers", href: "/shop?category=Audio", img: "/catalog/hero-1.webp" },
                        { title: "On your wrist", text: "Smartwatches & sport trackers", href: "/shop?category=Wearables", img: "/catalog/hero-2.webp" },
                    ].map((t) => (
                        <Link key={t.title} href={t.href} className="card group flex items-center justify-between gap-4 overflow-hidden p-6 transition-colors hover:border-line-strong">
                            <div>
                                <h2 className="text-xl font-semibold">{t.title}</h2>
                                <p className="mt-1 text-sm text-muted">{t.text}</p>
                                <span className="mt-4 inline-flex items-center gap-1 text-sm text-accent">Shop now <ArrowRightIcon size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                            </div>
                            <div className="grid size-28 shrink-0 place-items-center rounded-2xl bg-tile">
                                <img src={asset(t.img)} alt="" className="max-h-24 w-auto transition-transform duration-300 group-hover:scale-105" />
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            {/* Categories */}
            {categories.length > 0 && (
                <nav aria-label="Categories" className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
                    {categories.map((c) => {
                        const Icon = categoryIcons[c] || HomeIcon;
                        return (
                            <Link key={c} href={`/shop?category=${encodeURIComponent(c)}`} className="flex shrink-0 items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-muted transition-colors hover:border-accent hover:text-ink">
                                <Icon size={16} aria-hidden="true" /> {c}
                            </Link>
                        );
                    })}
                </nav>
            )}

            {error ? <div className="mt-16"><ErrorState message={error} /></div> : (
                <>
                    <Section title="Just landed" text="The newest listings from our sellers" href="/shop">
                        <ProductGrid products={latest} loading={loading} count={4} />
                    </Section>
                    <Section title="Top rated" text="Ranked by verified-buyer reviews" href="/shop">
                        <ProductGrid products={topRated} loading={loading} count={4} />
                    </Section>
                </>
            )}

            {/* Value props */}
            <section className="mt-20 grid gap-4 md:grid-cols-3" aria-label="Why Gearloft">
                {[
                    { icon: BadgeCheckIcon, title: "Verified stores", text: "Sellers apply with their details and an admin approves each store before its products go live." },
                    { icon: CalculatorIcon, title: "Honest totals", text: "Your total is recalculated from catalogue prices at checkout, never trusted from the browser." },
                    { icon: TruckIcon, title: "Tracked orders", text: "Each seller moves your order from placed to delivered, and you can review it once it arrives." },
                ].map((v) => (
                    <div key={v.title} className="card p-6">
                        <v.icon className="text-accent" size={22} aria-hidden="true" />
                        <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
                    </div>
                ))}
            </section>

            <div className="mt-20"><Newsletter /></div>
        </div>
    );
}
