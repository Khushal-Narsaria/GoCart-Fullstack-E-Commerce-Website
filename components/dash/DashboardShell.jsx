'use client'
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOutIcon, StoreIcon } from "lucide-react";
import toast from "react-hot-toast";
import Logo from "../Logo";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { signOut } from "@/lib/features/authSlice";

export default function DashboardShell({ tag, links, subtitle, children }) {
    const pathname = usePathname();
    const user = useAppSelector((s) => s.auth.user);
    const dispatch = useAppDispatch();
    const router = useRouter();
    const isActive = (href) => pathname === href || pathname === `${href}/` || (href !== links[0].href && pathname.startsWith(href));

    const out = async () => {
        await dispatch(signOut());
        toast.success("Signed out");
        router.push("/");
    };

    return (
        <div className="min-h-screen">
            <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
                <div className="flex h-16 items-center gap-4 px-4 sm:px-6">
                    <Logo tag={tag} />
                    <div className="ml-auto flex items-center gap-2">
                        <Link href="/" className="hidden h-9 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:text-ink sm:flex"><StoreIcon size={16} aria-hidden="true" /> Storefront</Link>
                        <span className="hidden text-sm text-subtle md:inline">{user?.email}</span>
                        <button type="button" onClick={out} className="flex h-9 items-center gap-2 rounded-lg border border-line px-3 text-sm text-muted hover:text-ink"><LogOutIcon size={15} aria-hidden="true" /> Sign out</button>
                    </div>
                </div>
            </header>
            <div className="flex">
                <nav aria-label={`${tag} navigation`} className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 flex-col gap-1 border-r border-line p-3 md:flex">
                    {subtitle && <div className="mb-3 px-3 pt-2 text-xs uppercase tracking-wider text-subtle">{subtitle}</div>}
                    {links.map((l) => (
                        <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
                            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${isActive(l.href) ? "bg-surface-2 text-ink" : "text-muted hover:bg-surface hover:text-ink"}`}>
                            <l.icon size={17} className={isActive(l.href) ? "text-accent" : ""} aria-hidden="true" /> {l.name}
                            {l.badge ? <span className="ml-auto rounded-full bg-accent px-1.5 text-[11px] font-semibold text-on-accent">{l.badge}</span> : null}
                        </Link>
                    ))}
                </nav>
                <main id="main" className="min-w-0 flex-1 px-4 pb-28 pt-8 sm:px-8 lg:px-12">{children}</main>
            </div>
            {/* Mobile bottom navigation */}
            <nav aria-label={`${tag} navigation`} className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-bg/95 backdrop-blur md:hidden">
                {links.map((l) => (
                    <Link key={l.href} href={l.href} aria-current={isActive(l.href) ? "page" : undefined}
                        className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] ${isActive(l.href) ? "text-accent" : "text-muted"}`}>
                        <l.icon size={19} aria-hidden="true" />{l.short || l.name}
                    </Link>
                ))}
            </nav>
        </div>
    );
}

export function StatCard({ label, value, icon: Icon, hint }) {
    return (
        <div className="card p-5">
            <div className="flex items-center justify-between text-sm text-muted">{label}{Icon && <Icon size={18} className="text-accent" aria-hidden="true" />}</div>
            <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{value}</p>
            {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
        </div>
    );
}
