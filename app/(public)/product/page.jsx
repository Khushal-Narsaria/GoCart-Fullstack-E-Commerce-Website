'use client'
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheckIcon, ChevronRightIcon, PackageXIcon, ShieldCheckIcon, TruckIcon } from "lucide-react";
import toast from "react-hot-toast";
import { asset } from "@/lib/api";
import { formatDate, formatMoney, useApiQuery } from "@/lib/hooks";
import { addToCart } from "@/lib/features/cartSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import Counter from "@/components/Counter";
import { Button, EmptyState, ErrorState, Spinner, Stars, StoreLogo } from "@/components/ui";

function ProductView({ product }) {
    const [image, setImage] = useState(0);
    const [tab, setTab] = useState("description");
    const inCart = useAppSelector((s) => s.cart.cartItems[product.id] || 0);
    const dispatch = useAppDispatch();
    const router = useRouter();
    const off = Math.round(((product.mrp - product.price) / product.mrp) * 100);

    const add = () => {
        dispatch(addToCart({ productId: product.id }));
        toast.success(`${product.name} added to cart`);
    };

    return (
        <article className="pt-6">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-subtle">
                <Link href="/shop" className="hover:text-ink">Shop</Link><ChevronRightIcon size={14} aria-hidden="true" />
                <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-ink">{product.category}</Link><ChevronRightIcon size={14} aria-hidden="true" />
                <span className="truncate text-muted" aria-current="page">{product.name}</span>
            </nav>

            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                <div className="flex min-w-0 flex-col-reverse gap-3 sm:flex-row">
                    {product.images.length > 1 && (
                        <div className="flex max-w-full flex-wrap gap-3 sm:flex-col" role="group" aria-label="Product images">
                            {product.images.map((src, i) => (
                                <button key={i} type="button" onClick={() => setImage(i)} aria-label={`Show image ${i + 1}`} aria-pressed={image === i}
                                    className={`grid size-20 place-items-center rounded-xl bg-tile p-2 ring-2 ${image === i ? "ring-accent" : "ring-transparent"}`}>
                                    <img src={asset(src)} alt="" className="max-h-full" />
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="grid aspect-square w-full min-w-0 grid-cols-1 place-items-center sm:w-auto sm:flex-1 rounded-3xl bg-tile p-[12%]">
                        <img src={asset(product.images[image])} alt={product.name} className="h-full min-h-0 w-full min-w-0 object-contain" />
                    </div>
                </div>

                <div>
                    <Link href={`/shop/store?u=${product.store.username}`} className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink">
                        <StoreLogo store={product.store} size={24} /> {product.store.name} <BadgeCheckIcon size={14} className="text-accent" aria-label="Verified store" />
                    </Link>
                    <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{product.name}</h1>
                    <div className="mt-3 flex items-center gap-2 text-sm text-muted">
                        <Stars value={product.ratingAverage} />
                        <span>{product.ratingCount ? `${product.ratingAverage} · ${product.ratingCount} review${product.ratingCount === 1 ? "" : "s"}` : "No reviews yet"}</span>
                    </div>
                    <div className="mt-6 flex items-baseline gap-3">
                        <p className="font-display text-4xl font-semibold">{formatMoney(product.price)}</p>
                        {off > 0 && <><p className="text-lg text-subtle line-through">{formatMoney(product.mrp)}</p><span className="rounded-full bg-accent/10 px-2 py-0.5 text-sm font-medium text-accent">Save {off}%</span></>}
                    </div>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        {!product.inStock ? (
                            <p className="rounded-xl border border-line px-4 py-3 text-muted">Currently out of stock</p>
                        ) : inCart ? (
                            <>
                                <Counter productId={product.id} name={product.name} />
                                <Button size="lg" onClick={() => router.push("/cart")}>Go to cart</Button>
                            </>
                        ) : (
                            <Button size="lg" onClick={add}>Add to cart</Button>
                        )}
                    </div>

                    <ul className="mt-8 space-y-3 border-t border-line pt-6 text-sm text-muted">
                        <li className="flex items-center gap-3"><TruckIcon size={18} className="text-accent" aria-hidden="true" /> Free shipping, pay cash on delivery</li>
                        <li className="flex items-center gap-3"><ShieldCheckIcon size={18} className="text-accent" aria-hidden="true" /> Sold by an admin-approved store</li>
                    </ul>
                </div>
            </div>

            <div className="mt-16">
                <div role="tablist" aria-label="Product information" className="flex gap-1 border-b border-line">
                    {[["description", "Description"], ["reviews", `Reviews (${product.ratingCount})`]].map(([id, label]) => (
                        <button key={id} role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls={`panel-${id}`} type="button" onClick={() => setTab(id)}
                            className={`-mb-px border-b-2 px-4 py-3 text-sm font-medium ${tab === id ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"}`}>{label}</button>
                    ))}
                </div>
                <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="py-8">
                    {tab === "description" ? <p className="max-w-2xl leading-relaxed text-muted">{product.description}</p>
                        : product.reviews.length === 0 ? <p className="text-muted">No reviews yet. Buyers can review a product once their order is delivered.</p>
                            : (
                                <ul className="grid gap-4 md:grid-cols-2">
                                    {product.reviews.map((r) => (
                                        <li key={r.id} className="card p-5">
                                            <Stars value={r.rating} />
                                            <p className="mt-3 text-sm leading-relaxed">{r.review}</p>
                                            <p className="mt-4 text-xs text-subtle">{r.userName} · {formatDate(r.createdAt)} · Verified purchase</p>
                                        </li>
                                    ))}
                                </ul>
                            )}
                </div>
            </div>
        </article>
    );
}

function ProductPage() {
    const id = useSearchParams().get("id");
    const { data, loading, error, reload } = useApiQuery((api) => api.getProduct(id || ""), [id]);
    if (loading) return <Spinner label="Loading product" />;
    if (error) return <div className="pt-10"><ErrorState message={error} onRetry={reload} /></div>;
    if (!data) return <div className="pt-10"><EmptyState icon={PackageXIcon} title="Product not found" text="It may have been removed by the seller, or the store is no longer active." action={<Link className="text-accent" href="/shop">Back to the shop</Link>} /></div>;
    return <ProductView product={data} />;
}

export default function Page() {
    return <Suspense><ProductPage /></Suspense>;
}
