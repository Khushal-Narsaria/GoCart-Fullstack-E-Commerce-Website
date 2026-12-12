'use client'
import { StoreIcon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { useApiQuery } from "@/lib/hooks";
import { fetchProducts } from "@/lib/features/productSlice";
import { useAppDispatch } from "@/lib/store";
import StoreCard from "@/components/dash/StoreCard";
import { EmptyState, ErrorState, PageHeader, Spinner, Toggle } from "@/components/ui";

export default function AdminStores() {
    const { data, loading, error, reload, setData } = useApiQuery((api) => api.listStores());
    const dispatch = useAppDispatch();

    const toggle = async (store) => {
        try {
            const updated = await (await getApi()).toggleStoreActive(store.id);
            setData((list) => list.map((s) => (s.id === store.id ? { ...s, ...updated } : s)));
            dispatch(fetchProducts());
            toast.success(`${store.name} ${updated.isActive ? "activated" : "deactivated"}`);
        } catch (e) { toast.error(errorMessage(e)); }
    };

    if (loading) return <Spinner label="Loading stores" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    const stores = data.filter((s) => s.status !== "pending");
    return (
        <>
            <PageHeader eyebrow="Admin" title="Stores" text="Deactivating a store hides its products from the shop without deleting anything." />
            {stores.length === 0 ? <EmptyState icon={StoreIcon} title="No stores yet" /> : (
                <div className="space-y-4">
                    {stores.map((s) => (
                        <StoreCard key={s.id} store={s}>
                            {s.status === "approved" && (
                                <label className="flex items-center gap-3 text-sm text-muted">
                                    Active <Toggle checked={s.isActive} onChange={() => toggle(s)} label={`${s.name} active`} />
                                </label>
                            )}
                        </StoreCard>
                    ))}
                </div>
            )}
        </>
    );
}
