'use client'
import Link from "next/link";
import { PackageIcon, PencilIcon, Trash2Icon } from "lucide-react";
import toast from "react-hot-toast";
import { asset, errorMessage, getApi } from "@/lib/api";
import { formatMoney, useApiQuery } from "@/lib/hooks";
import { fetchProducts } from "@/lib/features/productSlice";
import { useAppDispatch } from "@/lib/store";
import { ButtonLink, EmptyState, ErrorState, PageHeader, Spinner, Toggle } from "@/components/ui";

export default function ManageProducts() {
    const { data: products, loading, error, reload, setData } = useApiQuery((api) => api.listMyProducts());
    const dispatch = useAppDispatch();

    const toggle = async (p) => {
        try {
            const updated = await (await getApi()).toggleStock(p.id);
            setData((list) => list.map((x) => (x.id === p.id ? updated : x)));
            dispatch(fetchProducts());
            toast.success(updated.inStock ? `${p.name} is back in stock` : `${p.name} marked out of stock`);
        } catch (e) { toast.error(errorMessage(e)); }
    };
    const remove = async (p) => {
        if (!window.confirm(`Delete “${p.name}”? Existing orders keep their copy of the product details.`)) return;
        try {
            await (await getApi()).deleteProduct(p.id);
            setData((list) => list.filter((x) => x.id !== p.id));
            dispatch(fetchProducts());
            toast.success("Product deleted");
        } catch (e) { toast.error(errorMessage(e)); }
    };

    if (loading) return <Spinner label="Loading products" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Catalogue" title="Products" text={`${products.length} listing${products.length === 1 ? "" : "s"}`} actions={<ButtonLink href="/store/add-product" size="sm">Add product</ButtonLink>} />
            {products.length === 0 ? <EmptyState icon={PackageIcon} title="No products yet" text="Add your first product to start selling." action={<ButtonLink href="/store/add-product">Add product</ButtonLink>} /> : (
                <div className="card overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="border-b border-line text-xs uppercase tracking-wider text-subtle">
                            <tr><th scope="col" className="px-5 py-3 font-medium">Product</th><th scope="col" className="px-5 py-3 font-medium">Category</th><th scope="col" className="px-5 py-3 font-medium">Price</th><th scope="col" className="px-5 py-3 font-medium">In stock</th><th scope="col" className="px-5 py-3 text-right font-medium">Actions</th></tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {products.map((p) => (
                                <tr key={p.id}>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-tile p-1.5"><img src={asset(p.images[0])} alt="" className="max-h-full" /></span>
                                            <Link href={`/product?id=${p.id}`} className="font-medium hover:text-accent">{p.name}</Link>
                                        </div>
                                    </td>
                                    <td className="px-5 py-3 text-muted">{p.category}</td>
                                    <td className="px-5 py-3 tabular-nums">{formatMoney(p.price)} <span className="text-xs text-subtle line-through">{formatMoney(p.mrp)}</span></td>
                                    <td className="px-5 py-3"><Toggle checked={p.inStock} onChange={() => toggle(p)} label={`${p.name} in stock`} /></td>
                                    <td className="px-5 py-3">
                                        <div className="flex justify-end gap-1">
                                            <Link href={`/store/add-product?id=${p.id}`} aria-label={`Edit ${p.name}`} title="Edit" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"><PencilIcon size={16} /></Link>
                                            <button type="button" onClick={() => remove(p)} aria-label={`Delete ${p.name}`} title="Delete" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger"><Trash2Icon size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </>
    );
}
