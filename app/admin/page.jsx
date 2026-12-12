'use client'
import Link from "next/link";
import { BanknoteIcon, ClipboardListIcon, MailIcon, PackageIcon, ShieldCheckIcon, StoreIcon, UsersIcon } from "lucide-react";
import { formatMoney, useApiQuery } from "@/lib/hooks";
import { StatCard } from "@/components/dash/DashboardShell";
import OrdersChart from "@/components/dash/OrdersChart";
import { ErrorState, PageHeader, Spinner } from "@/components/ui";

export default function AdminOverview() {
    const { data, loading, error, reload } = useApiQuery((api) => api.adminDashboard());
    if (loading) return <Spinner label="Loading dashboard" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Admin" title="Marketplace overview" text="Every figure here is computed live from the orders, stores and accounts in the data store." />
            {data.pendingStores > 0 && (
                <Link href="/admin/approve" className="mb-6 flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3 text-sm text-warn hover:border-warn/60">
                    <ShieldCheckIcon size={18} aria-hidden="true" /> {data.pendingStores} store application{data.pendingStores > 1 ? "s" : ""} waiting for review
                </Link>
            )}
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <StatCard label="Revenue" value={formatMoney(data.revenue)} icon={BanknoteIcon} hint="All non-cancelled orders" />
                <StatCard label="Orders" value={data.orders} icon={ClipboardListIcon} />
                <StatCard label="Live stores" value={data.stores} icon={StoreIcon} hint={`${data.pendingStores} pending`} />
                <StatCard label="Products" value={data.products} icon={PackageIcon} />
                <StatCard label="Customers" value={data.customers} icon={UsersIcon} />
                <StatCard label="Newsletter" value={data.subscribers} icon={MailIcon} hint="Subscribers" />
            </div>
            <section className="card mt-8 p-5 sm:p-6" aria-labelledby="chart-title">
                <h2 id="chart-title" className="mb-4 text-lg font-semibold">Orders per day</h2>
                <OrdersChart data={data.ordersByDay} />
            </section>
        </>
    );
}
