import Link from "next/link";
import Logo from "./Logo";

const sections = [
    { title: "Shop", links: [["All products", "/shop"], ["Audio", "/shop?category=Audio"], ["Wearables", "/shop?category=Wearables"], ["Smart Home", "/shop?category=Smart%20Home"]] },
    { title: "Account", links: [["Sign in", "/login"], ["My orders", "/orders"], ["Cart", "/cart"]] },
    { title: "Sell", links: [["Open a store", "/create-store"], ["Seller dashboard", "/store"]] },
];

export default function Footer() {
    return (
        <footer className="mt-24 border-t border-line">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
                <div>
                    <Logo />
                    <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                        Gearloft is a multi-vendor marketplace for considered tech. Every store is reviewed by an admin before it can sell.
                    </p>
                    <p className="mt-4 text-xs text-subtle">
                        Portfolio project by <a className="underline decoration-line-strong underline-offset-4 hover:text-ink" href="https://khushal-narsaria.github.io/">Khushal Narsaria</a>.
                        Built on the open-source GoCart template by GreatStack.
                    </p>
                </div>
                {sections.map((s) => (
                    <div key={s.title}>
                        <h2 className="mb-4 text-sm font-semibold">{s.title}</h2>
                        <ul className="space-y-2.5 text-sm">
                            {s.links.map(([label, href]) => <li key={label}><Link href={href} className="text-muted hover:text-ink">{label}</Link></li>)}
                        </ul>
                    </div>
                ))}
            </div>
            <div className="border-t border-line">
                <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-subtle sm:px-6">
                    © {new Date().getFullYear()} Gearloft demo. No real payments are taken; orders are cash on delivery in a demo store.
                </p>
            </div>
        </footer>
    );
}
