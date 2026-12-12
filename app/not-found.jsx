import Link from "next/link";

export default function NotFound() {
    return (
        <main id="main" className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="font-display text-7xl font-semibold text-accent">404</p>
            <h1 className="text-2xl font-semibold">This page wandered off</h1>
            <p className="text-muted">The link may be broken, or the page may have moved.</p>
            <Link href="/" className="mt-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-on-accent">Back to the shop</Link>
        </main>
    );
}
