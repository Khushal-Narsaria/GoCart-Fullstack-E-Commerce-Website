import Link from "next/link";

export default function Logo({ tag, href = "/" }) {
    return (
        <Link href={href} className="group inline-flex items-center gap-2.5" aria-label={`Gearloft${tag ? ` ${tag}` : ""} home`}>
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                <rect width="32" height="32" rx="9" fill="#e8b04b" />
                <path d="M9 21.5V12l7-4 7 4v9.5" fill="none" stroke="#1c1206" strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M13 23v-6h6v6" fill="none" stroke="#1c1206" strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
            <span className="font-display text-xl font-semibold tracking-tight text-ink">gearloft</span>
            {tag && <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider text-accent">{tag}</span>}
        </Link>
    );
}
