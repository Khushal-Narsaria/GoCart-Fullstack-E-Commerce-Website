'use client'
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { CATEGORIES } from "@/lib/data/types";
import { fetchProducts } from "@/lib/features/productSlice";
import { useAppDispatch } from "@/lib/store";
import ImagePicker from "@/components/ImagePicker";
import { Button, Field, PageHeader, Spinner } from "@/components/ui";

const empty = { name: "", description: "", mrp: "", price: "", category: "" };

function ProductForm() {
    const editId = useSearchParams().get("id");
    const router = useRouter();
    const dispatch = useAppDispatch();
    const [form, setForm] = useState(empty);
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(Boolean(editId));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!editId) { setForm(empty); setImages([]); setLoading(false); return; }
        getApi().then((api) => api.listMyProducts()).then((list) => {
            const p = list.find((x) => x.id === editId);
            if (!p) { toast.error("Product not found"); router.replace("/store/manage-product"); return; }
            setForm({ name: p.name, description: p.description, mrp: String(p.mrp), price: String(p.price), category: p.category });
            setImages(p.images);
            setLoading(false);
        });
    }, [editId, router]);

    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const discount = Number(form.mrp) > 0 && Number(form.price) > 0 ? Math.round((1 - Number(form.price) / Number(form.mrp)) * 100) : null;

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            const api = await getApi();
            const input = { ...form, mrp: Number(form.mrp), price: Number(form.price), images };
            if (editId) await api.updateProduct(editId, input);
            else await api.createProduct(input);
            dispatch(fetchProducts());
            toast.success(editId ? "Product updated" : "Product published");
            router.push("/store/manage-product");
        } catch (err) {
            setError(errorMessage(err));
            setSaving(false);
        }
    };

    if (loading) return <Spinner />;
    return (
        <>
            <PageHeader eyebrow="Catalogue" title={editId ? "Edit product" : "Add a product"} text="Products go live in the shop as soon as you save." />
            <form onSubmit={submit} className="card grid max-w-3xl gap-5 p-6 sm:p-8">
                <ImagePicker label="Product images (1-4)" images={images} onChange={setImages} max={4} idPrefix="product-images" />
                <Field label="Name" name="name" value={form.name} onChange={set} required minLength={3} maxLength={80} />
                <Field as="textarea" label="Description" name="description" rows={5} value={form.description} onChange={set} required minLength={20} maxLength={2000} hint="At least 20 characters." />
                <div className="grid gap-5 sm:grid-cols-3">
                    <Field label="List price ($)" type="number" step="0.01" min="0.01" name="mrp" value={form.mrp} onChange={set} required />
                    <Field label="Offer price ($)" type="number" step="0.01" min="0.01" name="price" value={form.price} onChange={set} required
                        error={discount !== null && discount < 0 ? "Offer price must not exceed the list price" : undefined}
                        hint={discount !== null && discount >= 0 ? `${discount}% off list price` : undefined} />
                    <Field as="select" label="Category" name="category" value={form.category} onChange={set} required>
                        <option value="">Choose…</option>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </Field>
                </div>
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <div className="flex gap-3">
                    <Button type="submit" size="lg" loading={saving}>{editId ? "Save changes" : "Publish product"}</Button>
                    {editId && <Button type="button" variant="ghost" size="lg" onClick={() => router.push("/store/manage-product")}>Cancel</Button>}
                </div>
            </form>
        </>
    );
}

export default function Page() {
    return <Suspense><ProductForm /></Suspense>;
}
