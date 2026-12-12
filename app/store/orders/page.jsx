'use client'
import { useState } from "react";
import { ClipboardListIcon } from "lucide-react";
import toast from "react-hot-toast";
import { asset, errorMessage, getApi } from "@/lib/api";
import { formatDate, formatMoney, STATUS_LABEL, useApiQuery } from "@/lib/hooks";
import { ORDER_STATUSES } from "@/lib/data/types";
import { StatusBadge } from "@/components/OrderStatus";
import { EmptyState, ErrorState, Modal, PageHeader, Spinner } from "@/components/ui";

export default function StoreOrders() {
    const { data: orders, loading, error, reload, setData } = useApiQuery((api) => api.listStoreOrders());
    const [selected, setSelected] = useState(null);

    const update = async (order, status) => {
        if (status === "CANCELLED" && !window.confirm("Cancel this order? This can't be undone.")) return;
        try {
            const updated = await (await getApi()).updateOrderStatus(order.id, status);
            setData((list) => list.map((o) => (o.id === order.id ? updated : o)));
            toast.success(`Order marked ${STATUS_LABEL[status].toLowerCase()}`);
        } catch (e) { toast.error(errorMessage(e)); }
    };

    if (loading) return <Spinner label="Loading orders" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Fulfilment" title="Orders" text="Move orders through to delivered. Cash on delivery is marked paid on delivery." />
            {orders.length === 0 ? <EmptyState icon={ClipboardListIcon} title="No orders yet" text="Orders for your products will appear here." /> : (
                <div className="card overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="border-b border-line text-xs uppercase tracking-wider text-subtle">
                            <tr>{["Order", "Customer", "Items", "Total", "Placed", "Status"].map((h) => <th key={h} scope="col" className="px-5 py-3 font-medium">{h}</th>)}</tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {orders.map((o) => {
                                const closed = o.status === "DELIVERED" || o.status === "CANCELLED";
                                return (
                                    <tr key={o.id}>
                                        <td className="px-5 py-3"><button type="button" onClick={() => setSelected(o)} className="font-mono text-xs text-accent underline-offset-4 hover:underline">#{o.id.replace(/^ord_/, "").slice(-8).toUpperCase()}</button></td>
                                        <td className="px-5 py-3">{o.customer?.name ?? "—"}</td>
                                        <td className="px-5 py-3 text-muted">{o.items.reduce((s, i) => s + i.quantity, 0)}</td>
                                        <td className="px-5 py-3 tabular-nums">{formatMoney(o.total)}{o.coupon && <span className="ml-2 text-xs text-ok">{o.coupon.code}</span>}</td>
                                        <td className="px-5 py-3 text-muted">{formatDate(o.createdAt)}</td>
                                        <td className="px-5 py-3">
                                            {closed ? <StatusBadge status={o.status} /> : (
                                                <>
                                                    <label htmlFor={`status-${o.id}`} className="sr-only">Status for order {o.id.slice(-8)}</label>
                                                    <select id={`status-${o.id}`} value={o.status} onChange={(e) => update(o, e.target.value)} className="field h-9 w-auto py-0 text-sm">
                                                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                                                    </select>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
            {selected && (
                <Modal title={`Order #${selected.id.replace(/^ord_/, "").slice(-8).toUpperCase()}`} onClose={() => setSelected(null)} wide>
                    <div className="grid gap-6 text-sm sm:grid-cols-2">
                        <div>
                            <h3 className="mb-2 font-semibold">Customer</h3>
                            <p>{selected.address.name}</p>
                            <p className="text-muted">{selected.address.email} · {selected.address.phone}</p>
                            <p className="mt-2 text-muted">{selected.address.street}, {selected.address.city}, {selected.address.state} {selected.address.zip}, {selected.address.country}</p>
                        </div>
                        <div>
                            <h3 className="mb-2 font-semibold">Payment</h3>
                            <p className="text-muted">Cash on delivery · {selected.isPaid ? "Paid" : "Not yet paid"}</p>
                            <p className="mt-2"><StatusBadge status={selected.status} /></p>
                        </div>
                    </div>
                    <ul className="mt-6 divide-y divide-line border-y border-line">
                        {selected.items.map((i) => (
                            <li key={i.productId} className="flex items-center gap-3 py-3 text-sm">
                                <span className="grid size-12 place-items-center rounded-lg bg-tile p-1.5"><img src={asset(i.image)} alt="" className="max-h-full" /></span>
                                <span className="flex-1">{i.name}<span className="block text-xs text-subtle">{formatMoney(i.price)} × {i.quantity}</span></span>
                                <span className="tabular-nums">{formatMoney(i.price * i.quantity)}</span>
                            </li>
                        ))}
                    </ul>
                    <dl className="mt-4 space-y-1 text-sm">
                        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(selected.subtotal)}</dd></div>
                        {selected.discount > 0 && <div className="flex justify-between text-ok"><dt>Coupon {selected.coupon?.code}</dt><dd>−{formatMoney(selected.discount)}</dd></div>}
                        <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatMoney(selected.total)}</dd></div>
                    </dl>
                </Modal>
            )}
        </>
    );
}
