'use client'
import { useState } from "react";
import { ClockIcon, StoreIcon, XCircleIcon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { useApiQuery } from "@/lib/hooks";
import { setUser } from "@/lib/features/authSlice";
import { useAppDispatch } from "@/lib/store";
import RequireRole from "@/components/RequireRole";
import ImagePicker from "@/components/ImagePicker";
import { Button, ButtonLink, EmptyState, ErrorState, Field, PageHeader, Spinner } from "@/components/ui";

const empty = { name: "", username: "", description: "", email: "", contact: "", address: "" };

function StoreForm({ existing, onSubmitted }) {
    const [form, setForm] = useState(existing ? { ...empty, ...existing } : empty);
    const [logo, setLogo] = useState(existing?.logo ? [existing.logo] : []);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const dispatch = useAppDispatch();
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            const api = await getApi();
            const store = await api.createStore({ ...form, logo: logo[0] || "" });
            dispatch(setUser(await api.me()));
            toast.success("Application submitted");
            onSubmitted(store);
        } catch (err) {
            setError(errorMessage(err));
            setSaving(false);
        }
    };

    return (
        <form onSubmit={submit} className="card grid max-w-3xl gap-5 p-6 sm:p-8">
            <ImagePicker label="Store logo (optional)" images={logo} onChange={setLogo} max={1} idPrefix="logo" />
            <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Store name" name="name" value={form.name} onChange={set} required minLength={3} maxLength={60} />
                <Field label="Store username" name="username" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase() })} required pattern="[a-z0-9][a-z0-9\-]{1,28}[a-z0-9]" hint="Your store URL. Lowercase letters, numbers and dashes." />
            </div>
            <Field as="textarea" label="Description" name="description" rows={4} value={form.description} onChange={set} required minLength={20} maxLength={600} hint="What do you sell? At least 20 characters." />
            <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Contact email" type="email" name="email" value={form.email} onChange={set} required />
                <Field label="Contact number" type="tel" name="contact" value={form.contact} onChange={set} required />
            </div>
            <Field as="textarea" label="Business address" name="address" rows={2} value={form.address} onChange={set} required />
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <div><Button type="submit" size="lg" loading={saving}>Submit for review</Button></div>
        </form>
    );
}

function CreateStore() {
    const { data: store, loading, error, reload, setData } = useApiQuery((api) => api.myStore());
    const [reapply, setReapply] = useState(false);
    if (loading) return <Spinner />;
    if (error) return <ErrorState message={error} onRetry={reload} />;

    if (store && !reapply) {
        if (store.status === "approved") {
            return <EmptyState icon={StoreIcon} title={`${store.name} is live`} text="Your store has been approved. Manage products and orders from your dashboard." action={<ButtonLink href="/store">Open seller dashboard</ButtonLink>} />;
        }
        if (store.status === "pending") {
            return <EmptyState icon={ClockIcon} title="Application under review" text={`Thanks! An admin will review ${store.name} soon. You can start listing products as soon as it's approved.`} action={<ButtonLink href="/shop" variant="secondary">Keep browsing</ButtonLink>} />;
        }
        return <EmptyState icon={XCircleIcon} title="Your application was not approved" text="You can update your details and apply again." action={<Button onClick={() => setReapply(true)}>Edit and re-apply</Button>} />;
    }
    return (
        <>
            <PageHeader eyebrow="Sell on Gearloft" title={reapply ? "Update your application" : "Open your store"} text="Tell us about your business. An admin reviews every store before its products go live." />
            <StoreForm existing={reapply ? store : null} onSubmitted={(s) => { setReapply(false); setData(s); }} />
        </>
    );
}

export default function Page() {
    return (
        <div className="pt-10">
            <RequireRole roles={["customer", "seller"]}><CreateStore /></RequireRole>
        </div>
    );
}
