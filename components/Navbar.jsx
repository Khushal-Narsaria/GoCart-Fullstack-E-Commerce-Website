'use client'
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LayoutDashboardIcon, LogOutIcon, MenuIcon, PackageIcon, SearchIcon, ShieldIcon, ShoppingBagIcon, StoreIcon, UserIcon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import Logo from "./Logo";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { signOut } from "@/lib/features/authSlice";

const links = [
    { href: "/", label: "Home" },
    { href: "/shop", label: "Shop" },
    { href: "/create-store", label: "Sell on Gearloft" },
];

function AccountMenu({ user }) {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const dispatch = useAppDispatch();
    const router = useRouter();
    useEffect(() => {
        const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
        const esc = (e) => e.key === "Escape" && setOpen(false);
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", esc);
        return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
    }, []);
    const doSignOut = async () => {
        await dispatch(signOut());
        setOpen(false);
        toast.success("Signed out");
        router.push("/");
    };
    const item = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink";
    return (
        <div className="relative" ref={ref}>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
                className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-2.5 text-sm hover:border-line-strong">
                <span className="grid size-7 place-items-center rounded-lg bg-accent/15 font-display text-xs font-semibold text-accent">{user.name.slice(0, 1).toUpperCase()}</span>
                <span className="hidden max-w-28 truncate lg:inline">{user.name.split(" ")[0]}</span>
            </button>
            {open && (
                <div role="menu" className="card absolute right-0 top-12 z-50 w-60 p-2 shadow-2xl shadow-black/50">
                    <div className="border-b border-line px-3 pb-3 pt-1">
                        <p className="truncate text-sm font-medium">{user.name}</p>
                        <p className="truncate text-xs text-subtle">{user.email} · {user.role}</p>
                    </div>
                    <div className="pt-2" onClick={() => setOpen(false)}>
                        <Link role="menuitem" href="/orders" className={item}><PackageIcon size={16} /> My orders</Link>
                        {user.role === "seller" && <Link role="menuitem" href="/store" className={item}><LayoutDashboardIcon size={16} /> Seller dashboard</Link>}
                        {user.role === "customer" && <Link role="menuitem" href="/create-store" className={item}><StoreIcon size={16} /> Open a store</Link>}
                        {user.role === "admin" && <Link role="menuitem" href="/admin" className={item}><ShieldIcon size={16} /> Admin console</Link>}
                    </div>
                    <button role="menuitem" type="button" onClick={doSignOut} className={`${item} w-full`}><LogOutIcon size={16} /> Sign out</button>
                </div>
            )}
        </div>
    );
}

export default function Navbar() {
    const router = useRouter();
    const pathname = usePathname();
    const [search, setSearch] = useState("");
    const [mobileOpen, setMobileOpen] = useState(false);
    const cartCount = useAppSelector((s) => s.cart.total);
    const { user, status } = useAppSelector((s) => s.auth);

    useEffect(() => setMobileOpen(false), [pathname]);

    const handleSearch = (e) => {
        e.preventDefault();
        const q = search.trim();
        router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
    };

    const searchForm = (id) => (
        <form onSubmit={handleSearch} role="search" className="flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 focus-within:border-accent">
            <SearchIcon size={16} className="text-subtle" aria-hidden="true" />
            <label htmlFor={id} className="sr-only">Search products</label>
            <input id={id} className="w-full bg-transparent text-sm outline-none placeholder:text-subtle" type="search" placeholder="Search headphones, watches…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </form>
    );

    return (
        <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
            <nav aria-label="Main" className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
                <Logo />
                <ul className="ml-6 hidden items-center gap-1 md:flex">
                    {links.map((l) => (
                        <li key={l.href}>
                            <Link href={l.href} aria-current={pathname === l.href ? "page" : undefined}
                                className={`rounded-lg px-3 py-2 text-sm transition-colors ${pathname === l.href ? "text-ink" : "text-muted hover:text-ink"}`}>{l.label}</Link>
                        </li>
                    ))}
                </ul>
                <div className="ml-auto hidden w-72 lg:block">{searchForm("nav-search")}</div>
                <div className="ml-auto flex items-center gap-2 lg:ml-0">
                    <Link href="/cart" className="relative flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm hover:border-line-strong" aria-label={`Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`}>
                        <ShoppingBagIcon size={17} aria-hidden="true" />
                        <span className="hidden sm:inline">Cart</span>
                        {cartCount > 0 && <span aria-hidden="true" className="grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold text-on-accent">{cartCount}</span>}
                    </Link>
                    {status === "unknown" ? <span className="h-10 w-20 animate-pulse rounded-xl bg-surface" aria-hidden="true" />
                        : user ? <AccountMenu user={user} />
                            : <Link href={`/login?next=${encodeURIComponent(pathname)}`} className="flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-on-accent hover:bg-accent-strong"><UserIcon size={16} aria-hidden="true" /> Sign in</Link>}
                    <button type="button" className="grid size-10 place-items-center rounded-xl border border-line md:hidden" aria-label={mobileOpen ? "Close menu" : "Open menu"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((o) => !o)}>
                        {mobileOpen ? <XIcon size={18} /> : <MenuIcon size={18} />}
                    </button>
                </div>
            </nav>
            <div className="mx-auto max-w-7xl px-4 pb-3 sm:px-6 lg:hidden">{searchForm("nav-search-mobile")}</div>
            {mobileOpen && (
                <ul className="border-t border-line px-4 py-3 md:hidden">
                    {links.map((l) => <li key={l.href}><Link href={l.href} className="block rounded-lg px-3 py-3 text-muted hover:bg-surface hover:text-ink">{l.label}</Link></li>)}
                </ul>
            )}
        </header>
    );
}
