'use client'
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2Icon, PackageIcon } from "lucide-react";
import { asset } from "@/lib/api";
import { formatDate, formatMoney, useApiQuery } from "@/lib/hooks";
import RequireRole from "@/components/RequireRole";
import RatingModal from "@/components/RatingModal";
import { StatusBadge, StatusTrack } from "@/components/OrderStatus";
import { ButtonLink, EmptyState, ErrorState, PageHeader, Spinner } from "@/components/ui";

function OrdersList() {
    const placed = useSearchParams().get("placed");
    const { data: orders, loading, error, reload } = useApiQuery((api) => api.myOrders());
    const [rating, setRating] = useState(null);

    if (loading) return <Spinner label="Loading your orders" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Account" title="My orders" text={`${orders.length} order${orders.length === 1 ? "" : "s"}`} />
            {placed && (
                <p role="status" className="mb-6 flex items-center gap-2 rounded-xl border border-ok/30 bg-ok/5 px-4 py-3 text-sm text-ok">
                    <CheckCircle2Icon size={18} aria-hidden="true" /> Order placed. Sellers will update the status as it ships.
                </p>
            )}
            {orders.length === 0 ? (
                <EmptyState icon={PackageIcon} title="No orders yet" text="When you place an order it will show up here." action={<ButtonLink href="/shop">Start shopping</ButtonLink>} />
            ) : (
                <ul className="space-y-4">
                    {orders.map((o) => (
                        <li key={o.id} className="card p-5 sm:p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                                <div>
                                    <p className="text-sm font-medium">{o.storeName}</p>
                                    <p className="text-xs text-subtle">#{o.id.replace(/^ord_/, "").slice(-8).toUpperCase()} · {formatDate(o.createdAt)} · {o.paymentMethod === "COD" ? "Cash on delivery" : o.paymentMethod}{o.isPaid ? " · Paid" : ""}</p>
                                </div>
                                <div className="flex items-center gap-3"><StatusTrack status={o.status} /><span className="md:hidden"><StatusBadge status={o.status} /></span></div>
                            </div>
                            <ul className="divide-y divide-line">
                                {o.items.map((item) => {
                                    const rated = o.ratedProductIds.includes(item.productId);
                                    return (
                                        <li key={item.productId} className="flex items-center gap-4 py-4">
                                            <div className="grid size-16 shrink-0 place-items-center rounded-xl bg-tile p-2"><img src={asset(item.image)} alt="" className="max-h-full" /></div>
                                            <div className="min-w-0 flex-1">
                                                <Link href={`/product?id=${item.productId}`} className="font-medium hover:text-accent">{item.name}</Link>
                                                <p className="text-xs text-subtle">{formatMoney(item.price)} × {item.quantity}</p>
                                            </div>
                                            {o.status === "DELIVERED" && (rated
                                                ? <span className="text-xs text-subtle">Reviewed</span>
                                                : <button type="button" onClick={() => setRating({ orderId: o.id, productId: item.productId, name: item.name })} className="rounded-lg border border-line px-3 py-1.5 text-sm text-accent hover:border-accent">Write a review</button>)}
                                        </li>
                                    );
                                })}
                            </ul>
                            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-4 text-sm">
                                <p className="text-subtle">Ship to {o.address.name}, {o.address.street}, {o.address.city} {o.address.zip}</p>
                                <div className="text-right">
                                    {o.discount > 0 && <p className="text-xs text-ok">{o.coupon?.code}: −{formatMoney(o.discount)}</p>}
                                    <p className="font-display text-lg font-semibold">{formatMoney(o.total)}</p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {rating && <RatingModal target={rating} onClose={() => setRating(null)} onSaved={() => { setRating(null); reload(); }} />}
        </>
    );
}

export default function Orders() {
    return (
        <div className="pt-10">
            <RequireRole roles={["customer", "seller", "admin"]}>
                <Suspense><OrdersList /></Suspense>
            </RequireRole>
        </div>
    );
}
