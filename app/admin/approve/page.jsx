'use client'
import { useState } from "react";
import { ShieldCheckIcon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { useApiQuery } from "@/lib/hooks";
import { fetchProducts } from "@/lib/features/productSlice";
import { useAppDispatch } from "@/lib/store";
import StoreCard from "@/components/dash/StoreCard";
import { Button, EmptyState, ErrorState, PageHeader, Spinner } from "@/components/ui";

export default function Approvals() {
    const { data: stores, loading, error, reload, setData } = useApiQuery((api) => api.listStores("pending"));
    const [busy, setBusy] = useState(null);
    const dispatch = useAppDispatch();

    const decide = async (store, status) => {
        setBusy(`${store.id}:${status}`);
        try {
            await (await getApi()).setStoreStatus(store.id, status);
            setData((list) => list.filter((s) => s.id !== store.id));
            dispatch(fetchProducts());
            toast.success(`${store.name} ${status}`);
        } catch (e) { toast.error(errorMessage(e)); }
        setBusy(null);
    };

    if (loading) return <Spinner label="Loading applications" />;
    if (error) return <ErrorState message={error} onRetry={reload} />;
    return (
        <>
            <PageHeader eyebrow="Admin" title="Store approvals" text="Approve a store to let it list products; reject it to send it back to the seller." />
            {stores.length === 0 ? <EmptyState icon={ShieldCheckIcon} title="No applications pending" text="New store applications will appear here." /> : (
                <div className="space-y-4">
                    {stores.map((s) => (
                        <StoreCard key={s.id} store={s}>
                            <Button size="sm" loading={busy === `${s.id}:approved`} disabled={Boolean(busy)} onClick={() => decide(s, "approved")}>Approve</Button>
                            <Button size="sm" variant="danger" loading={busy === `${s.id}:rejected`} disabled={Boolean(busy)} onClick={() => decide(s, "rejected")}>Reject</Button>
                        </StoreCard>
                    ))}
                </div>
            )}
        </>
    );
}
