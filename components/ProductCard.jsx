import Link from "next/link";
import { asset } from "@/lib/api";
import { formatMoney } from "@/lib/hooks";
import { Stars } from "./ui";

export default function ProductCard({ product }) {
    const off = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
    return (
        <Link href={`/product?id=${product.id}`} className="group flex flex-col gap-3 rounded-2xl outline-offset-4">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-tile">
                <img src={asset(product.images[0])} alt={product.name} loading="lazy"
                    className="absolute inset-0 size-full object-contain p-[14%] transition-transform duration-300 group-hover:scale-105" />
                {off >= 5 && <span className="absolute left-3 top-3 rounded-full bg-bg/85 px-2 py-0.5 text-[11px] font-semibold text-accent">−{off}%</span>}
                {!product.inStock && <span className="absolute inset-x-3 bottom-3 rounded-lg bg-bg/85 py-1 text-center text-xs font-medium text-muted">Out of stock</span>}
            </div>
            <div className="flex items-start justify-between gap-3 px-0.5">
                <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                    <p className="mt-0.5 truncate text-xs text-subtle">{product.store.name}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                        <Stars value={product.ratingAverage} size={12} label={product.ratingCount ? `${product.ratingAverage} out of 5 stars` : "No reviews yet"} />
                        <span className="text-xs text-subtle">{product.ratingCount ? `(${product.ratingCount})` : "New"}</span>
                    </div>
                </div>
                <div className="text-right">
                    <p className="font-display text-sm font-semibold">{formatMoney(product.price)}</p>
                    {off > 0 && <p className="text-xs text-subtle line-through">{formatMoney(product.mrp)}</p>}
                </div>
            </div>
        </Link>
    );
}

export function ProductGrid({ products, loading, count = 8 }) {
    if (loading) {
        return (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4" aria-busy="true">
                {Array.from({ length: count }, (_, i) => (
                    <div key={i} className="flex flex-col gap-3"><div className="aspect-square animate-pulse rounded-2xl bg-surface-2" /><div className="h-4 w-2/3 animate-pulse rounded bg-surface-2" /></div>
                ))}
            </div>
        );
    }
    return (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
    );
}
