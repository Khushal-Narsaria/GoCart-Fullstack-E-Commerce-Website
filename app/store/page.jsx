'use client'
import Link from "next/link";
import { BanknoteIcon, ClipboardListIcon, PackageIcon, StarIcon } from "lucide-react";
import { formatDate, formatMoney, useApiQuery } from "@/lib/hooks";
import { StatCard } from "@/components/dash/DashboardShell";
import { useSellerStore } from "@/components/dash/SellerLayout";
import { ButtonLink, ErrorState, PageHeader, Spinner, Stars } from "@/components/ui";

export default function SellerOverview() {
    const store = useSellerStore();
    const { data, loading, error, reload } = useApiQuery((api) => api.sellerDashboard());
    if (loading) return <Spinner label="Loading dashboard" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Seller" title={store.name} text="Figures are computed from your store's orders and reviews."
                actions={<ButtonLink href={`/shop/store?u=${store.username}`} variant="secondary" size="sm">View public store</ButtonLink>} />
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <StatCard label="Products" value={data.totalProducts} icon={PackageIcon} />
                <StatCard label="Earnings" value={formatMoney(data.totalEarnings)} icon={BanknoteIcon} hint="Delivered (paid) orders" />
                <StatCard label="Orders" value={data.totalOrders} icon={ClipboardListIcon} hint={`${data.openOrders} open`} />
                <StatCard label="Reviews" value={data.reviews.length} icon={StarIcon} />
            </div>
            <h2 className="mb-4 mt-12 text-xl font-semibold">Latest reviews</h2>
            {data.reviews.length === 0 ? <p className="text-muted">No reviews yet. Customers can review products once an order is delivered.</p> : (
                <ul className="grid gap-4 lg:grid-cols-2">
                    {data.reviews.map((r) => (
                        <li key={r.id} className="card p-5">
                            <div className="flex items-center justify-between gap-3">
                                <Link href={`/product?id=${r.productId}`} className="font-medium hover:text-accent">{r.productName}</Link>
                                <Stars value={r.rating} />
                            </div>
                            <p className="mt-3 text-sm text-muted">{r.review}</p>
                            <p className="mt-3 text-xs text-subtle">{r.userName} · {formatDate(r.createdAt)}</p>
                        </li>
                    ))}
                </ul>
            )}
        </>
    );
}
