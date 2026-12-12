'use client'
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchXIcon } from "lucide-react";
import { useAppSelector } from "@/lib/store";
import { ProductGrid } from "@/components/ProductCard";
import { Button, EmptyState, ErrorState, PageHeader } from "@/components/ui";

function ShopContent() {
    const params = useSearchParams();
    const router = useRouter();
    const search = params.get("search") || "";
    const category = params.get("category") || "";
    const sort = params.get("sort") || "new";
    const { list, status, error } = useAppSelector((s) => s.product);
    const loading = status === "idle" || status === "loading";

    const categories = [...new Set(list.map((p) => p.category))].sort();
    const q = search.toLowerCase();
    let products = list.filter((p) =>
        (!category || p.category === category) &&
        (!q || `${p.name} ${p.category} ${p.store.name} ${p.description}`.toLowerCase().includes(q)));
    if (sort === "price-asc") products = [...products].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") products = [...products].sort((a, b) => b.price - a.price);
    if (sort === "rating") products = [...products].sort((a, b) => b.ratingAverage - a.ratingAverage);

    const setParam = (key, value) => {
        const next = new URLSearchParams(params.toString());
        if (value) next.set(key, value); else next.delete(key);
        router.replace(`/shop${next.toString() ? `?${next}` : ""}`, { scroll: false });
    };

    const chip = (active) => `rounded-full border px-4 py-1.5 text-sm transition-colors ${active ? "border-accent bg-accent text-on-accent" : "border-line text-muted hover:text-ink hover:border-line-strong"}`;

    return (
        <div className="pt-10">
            <PageHeader eyebrow="Shop" title={search ? `Results for “${search}”` : category || "All products"}
                text={loading ? "Loading…" : `${products.length} product${products.length === 1 ? "" : "s"}`} />
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
                    <button type="button" className={chip(!category)} aria-pressed={!category} onClick={() => setParam("category", "")}>All</button>
                    {categories.map((c) => <button type="button" key={c} className={chip(category === c)} aria-pressed={category === c} onClick={() => setParam("category", c)}>{c}</button>)}
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor="sort" className="text-sm text-muted">Sort</label>
                    <select id="sort" value={sort} onChange={(e) => setParam("sort", e.target.value === "new" ? "" : e.target.value)} className="field h-10 w-auto py-0">
                        <option value="new">Newest</option>
                        <option value="price-asc">Price: low to high</option>
                        <option value="price-desc">Price: high to low</option>
                        <option value="rating">Top rated</option>
                    </select>
                </div>
            </div>
            {error ? <ErrorState message={error} />
                : !loading && products.length === 0 ? (
                    <EmptyState icon={SearchXIcon} title="Nothing matches yet" text="Try a different search or clear the filters."
                        action={<Button variant="secondary" onClick={() => router.replace("/shop")}>Clear filters</Button>} />
                ) : <ProductGrid products={products} loading={loading} />}
        </div>
    );
}

export default function Shop() {
    return <Suspense><ShopContent /></Suspense>;
}
