'use client'
import { LayoutDashboardIcon, ShieldCheckIcon, StoreIcon, TicketPercentIcon } from "lucide-react";
import RequireRole from "../RequireRole";
import DashboardShell from "./DashboardShell";

const links = [
    { name: "Overview", href: "/admin", icon: LayoutDashboardIcon },
    { name: "Stores", href: "/admin/stores", icon: StoreIcon },
    { name: "Approvals", href: "/admin/approve", icon: ShieldCheckIcon },
    { name: "Coupons", href: "/admin/coupons", icon: TicketPercentIcon },
];

export default function AdminLayout({ children }) {
    return (
        <RequireRole roles={["admin"]}>
            <DashboardShell tag="Admin" links={links} subtitle="Marketplace admin">{children}</DashboardShell>
        </RequireRole>
    );
}
