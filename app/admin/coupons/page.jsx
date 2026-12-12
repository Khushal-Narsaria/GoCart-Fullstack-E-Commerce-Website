'use client'
import { useState } from "react";
import { TicketPercentIcon, Trash2Icon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { formatDate, useApiQuery } from "@/lib/hooks";
import { Badge, Button, EmptyState, ErrorState, Field, PageHeader, Spinner } from "@/components/ui";

const inAMonth = () => new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
const empty = () => ({ code: "", description: "", discount: "", forNewUser: false, expiresAt: inAMonth() });

export default function Coupons() {
    const { data: coupons, loading, error, reload, setData } = useApiQuery((api) => api.listCoupons());
    const [form, setForm] = useState(empty);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const create = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError("");
        try {
            const c = await (await getApi()).createCoupon({ ...form, discount: Number(form.discount), expiresAt: `${form.expiresAt}T23:59:59.000Z` });
            setData((list) => [c, ...list]);
            setForm(empty());
            toast.success(`Coupon ${c.code} created`);
        } catch (err) { setFormError(errorMessage(err)); }
        setSaving(false);
    };
    const remove = async (code) => {
        if (!window.confirm(`Delete coupon ${code}? Customers will no longer be able to use it.`)) return;
        try {
            await (await getApi()).deleteCoupon(code);
            setData((list) => list.filter((c) => c.code !== code));
            toast.success(`Coupon ${code} deleted`);
        } catch (e) { toast.error(errorMessage(e)); }
    };

    return (
        <>
            <PageHeader eyebrow="Admin" title="Coupons" text="Coupons are validated at checkout: expiry and first-order rules are enforced by the data layer." />
            <div className="grid gap-8 xl:grid-cols-[380px_1fr]">
                <form onSubmit={create} className="card grid h-fit gap-4 p-6" aria-labelledby="new-coupon">
                    <h2 id="new-coupon" className="text-lg font-semibold">New coupon</h2>
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Code" name="code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required pattern="[A-Za-z0-9]{3,20}" hint="3-20 letters/digits" />
                        <Field label="Discount (%)" type="number" name="discount" min={1} max={90} value={form.discount} onChange={set} required />
                    </div>
                    <Field label="Description" name="description" value={form.description} onChange={set} required minLength={3} />
                    <Field label="Expires on" type="date" name="expiresAt" value={form.expiresAt} min={new Date().toISOString().slice(0, 10)} onChange={set} required />
                    <label className="flex items-center gap-3 text-sm">
                        <input type="checkbox" checked={form.forNewUser} onChange={(e) => setForm({ ...form, forNewUser: e.target.checked })} className="size-4 accent-[#e8b04b]" />
                        First order only
                    </label>
                    {formError && <p role="alert" className="text-sm text-danger">{formError}</p>}
                    <Button type="submit" loading={saving}>Create coupon</Button>
                </form>
                <div>
                    {loading ? <Spinner /> : error ? <ErrorState message={error} onRetry={reload} /> : coupons.length === 0 ? (
                        <EmptyState icon={TicketPercentIcon} title="No coupons" text="Create one to offer a discount at checkout." />
                    ) : (
                        <div className="card overflow-x-auto">
                            <table className="w-full min-w-[560px] text-left text-sm">
                                <thead className="border-b border-line text-xs uppercase tracking-wider text-subtle">
                                    <tr>{["Code", "Discount", "Rules", "Expires", ""].map((h, i) => <th key={i} scope="col" className="px-5 py-3 font-medium">{h || <span className="sr-only">Actions</span>}</th>)}</tr>
                                </thead>
                                <tbody className="divide-y divide-line">
                                    {coupons.map((c) => {
                                        const expired = new Date(c.expiresAt) < new Date();
                                        return (
                                            <tr key={c.code}>
                                                <td className="px-5 py-3"><span className="font-mono font-medium">{c.code}</span><span className="block text-xs text-subtle">{c.description}</span></td>
                                                <td className="px-5 py-3 tabular-nums">{c.discount}%</td>
                                                <td className="px-5 py-3">{c.forNewUser ? <Badge tone="accent">First order</Badge> : <Badge>Everyone</Badge>}</td>
                                                <td className="px-5 py-3 text-muted">{formatDate(c.expiresAt)} {expired && <Badge tone="danger">expired</Badge>}</td>
                                                <td className="px-5 py-3 text-right">
                                                    <button type="button" onClick={() => remove(c.code)} aria-label={`Delete coupon ${c.code}`} title="Delete" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"><Trash2Icon size={16} /></button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
