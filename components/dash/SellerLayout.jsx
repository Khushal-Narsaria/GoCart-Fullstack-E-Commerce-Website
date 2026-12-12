'use client'
import { ClockIcon, LayoutDashboardIcon, ListOrderedIcon, PackageIcon, PlusSquareIcon, StoreIcon } from "lucide-react";
import { createContext, useContext } from "react";
import { useApiQuery } from "@/lib/hooks";
import RequireRole from "../RequireRole";
import DashboardShell from "./DashboardShell";
import { ButtonLink, EmptyState, ErrorState, Spinner } from "../ui";

const links = [
    { name: "Overview", short: "Overview", href: "/store", icon: LayoutDashboardIcon },
    { name: "Add product", short: "Add", href: "/store/add-product", icon: PlusSquareIcon },
    { name: "Products", short: "Products", href: "/store/manage-product", icon: PackageIcon },
    { name: "Orders", short: "Orders", href: "/store/orders", icon: ListOrderedIcon },
];

const SellerStore = createContext(null);
export const useSellerStore = () => useContext(SellerStore);

function Gate({ children }) {
    const { data: store, loading, error, reload } = useApiQuery((api) => api.myStore());
    if (loading) return <Spinner label="Loading your store" className="min-h-[60vh]" />;
    if (error) return <div className="p-8"><ErrorState message={error} onRetry={reload} /></div>;
    if (!store || store.status === "rejected") {
        return <div className="mx-auto max-w-xl p-8 pt-24"><EmptyState icon={StoreIcon} title={store ? "Store not approved" : "You don't have a store yet"} text={store ? "An admin rejected your application. Update it and apply again." : "Apply to open a store; an admin will review it."} action={<ButtonLink href="/create-store">{store ? "Update application" : "Open a store"}</ButtonLink>} /></div>;
    }
    if (store.status === "pending") {
        return <div className="mx-auto max-w-xl p-8 pt-24"><EmptyState icon={ClockIcon} title="Waiting for approval" text={`${store.name} is in the review queue. You'll be able to add products once an admin approves it.`} action={<ButtonLink href="/" variant="secondary">Back to the storefront</ButtonLink>} /></div>;
    }
    return (
        <SellerStore.Provider value={store}>
            <DashboardShell tag="Seller" links={links} subtitle={store.name}>{children}</DashboardShell>
        </SellerStore.Provider>
    );
}

export default function SellerLayout({ children }) {
    return <RequireRole roles={["seller"]}><Gate>{children}</Gate></RequireRole>;
}
