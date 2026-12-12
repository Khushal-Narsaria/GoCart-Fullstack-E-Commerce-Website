'use client'
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailIcon, MapPinIcon, StoreIcon } from "lucide-react";
import { formatDate, useApiQuery } from "@/lib/hooks";
import { ProductGrid } from "@/components/ProductCard";
import { EmptyState, ErrorState, Spinner, StoreLogo } from "@/components/ui";

function StorePage() {
    const username = useSearchParams().get("u") || "";
    const { data, loading, error, reload } = useApiQuery(async (api) => {
        const store = await api.getStore(username);
        return { store, products: store ? await api.listProducts({ storeUsername: username }) : [] };
    }, [username]);

    if (loading) return <Spinner label="Loading store" />;
    if (error) return <div className="pt-10"><ErrorState message={error} onRetry={reload} /></div>;
    if (!data.store) return <div className="pt-10"><EmptyState icon={StoreIcon} title="Store not found" text="This store doesn't exist or isn't open right now." action={<Link className="text-accent" href="/shop">Browse all products</Link>} /></div>;
    const { store, products } = data;
    return (
        <div className="pt-10">
            <section className="card grain flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-10">
                <StoreLogo store={store} size={88} />
                <div>
                    <h1 className="text-3xl font-semibold">{store.name}</h1>
                    <p className="mt-2 max-w-2xl text-muted">{store.description}</p>
                    <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-subtle">
                        <li className="flex items-center gap-2"><MapPinIcon size={15} aria-hidden="true" />{store.address}</li>
                        <li className="flex items-center gap-2"><MailIcon size={15} aria-hidden="true" /><a href={`mailto:${store.email}`} className="hover:text-ink">{store.email}</a></li>
                        <li>Selling since {formatDate(store.createdAt, { month: "long", year: "numeric" })}</li>
                    </ul>
                </div>
            </section>
            <h2 className="mb-6 mt-12 text-2xl font-semibold">Products <span className="text-subtle">({products.length})</span></h2>
            {products.length ? <ProductGrid products={products} /> : <p className="text-muted">This store hasn't listed anything yet.</p>}
        </div>
    );
}

export default function Page() {
    return <Suspense><StorePage /></Suspense>;
}
