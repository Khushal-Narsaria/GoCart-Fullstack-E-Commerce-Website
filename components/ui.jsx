'use client'
import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { Loader2Icon, StarIcon, XIcon } from "lucide-react";

const variants = {
    primary: "bg-accent text-on-accent hover:bg-accent-strong",
    secondary: "bg-surface-2 text-ink border border-line hover:border-line-strong",
    ghost: "text-muted hover:text-ink hover:bg-surface-2",
    danger: "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20",
};
const sizes = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-sm", lg: "h-12 px-7 text-base" };

export function Button({ variant = "primary", size = "md", loading = false, className = "", children, disabled, ...props }) {
    return (
        <button
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-150 active:translate-y-px disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`}
            {...props}
        >
            {loading && <Loader2Icon size={16} className="animate-spin" aria-hidden="true" />}
            {children}
        </button>
    );
}

export function ButtonLink({ href, variant = "primary", size = "md", className = "", children, ...props }) {
    return (
        <Link href={href} className={`inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-150 ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
            {children}
        </Link>
    );
}

export function IconButton({ label, className = "", children, ...props }) {
    return (
        <button type="button" aria-label={label} title={label} className={`inline-flex size-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-2 hover:text-ink ${className}`} {...props}>
            {children}
        </button>
    );
}

/** Labelled form control. Pass `as="textarea"` or `as="select"`. */
export function Field({ label, hint, error, as: As = "input", className = "", children, id, ...props }) {
    const auto = useId();
    const fieldId = id || auto;
    const describedBy = error ? `${fieldId}-err` : hint ? `${fieldId}-hint` : undefined;
    return (
        <div className={`flex flex-col gap-1.5 ${className}`}>
            <label htmlFor={fieldId} className="text-sm font-medium text-ink">{label}</label>
            <As id={fieldId} className="field" aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...props}>{children}</As>
            {error ? <p id={`${fieldId}-err`} className="text-xs text-danger">{error}</p>
                : hint ? <p id={`${fieldId}-hint`} className="text-xs text-subtle">{hint}</p> : null}
        </div>
    );
}

export function Toggle({ checked, onChange, label, disabled }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={onChange}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${checked ? "border-accent bg-accent" : "border-line-strong bg-surface-2"}`}
        >
            <span className={`inline-block size-4 rounded-full transition-transform ${checked ? "translate-x-6 bg-on-accent" : "translate-x-1 bg-muted"}`} />
        </button>
    );
}

export function Spinner({ label = "Loading", className = "" }) {
    return (
        <div role="status" className={`flex items-center justify-center gap-3 py-24 text-muted ${className}`}>
            <Loader2Icon className="animate-spin text-accent" size={22} aria-hidden="true" />
            <span className="text-sm">{label}…</span>
        </div>
    );
}

export function Skeleton({ className = "" }) {
    return <div className={`animate-pulse rounded-xl bg-surface-2 ${className}`} aria-hidden="true" />;
}

export function EmptyState({ icon: Icon, title, text, action }) {
    return (
        <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            {Icon && <span className="mb-1 grid size-12 place-items-center rounded-2xl bg-surface-2 text-accent"><Icon size={22} aria-hidden="true" /></span>}
            <h2 className="text-xl font-semibold">{title}</h2>
            {text && <p className="max-w-md text-sm text-muted">{text}</p>}
            {action && <div className="mt-3">{action}</div>}
        </div>
    );
}

export function ErrorState({ message, onRetry }) {
    return (
        <div role="alert" className="card flex flex-col items-center gap-3 border-danger/30 px-6 py-12 text-center">
            <p className="font-medium text-danger">Something went wrong</p>
            <p className="text-sm text-muted">{message}</p>
            {onRetry && <Button variant="secondary" size="sm" onClick={onRetry}>Try again</Button>}
        </div>
    );
}

const badgeTones = {
    neutral: "bg-surface-2 text-muted border-line",
    accent: "bg-accent/10 text-accent border-accent/30",
    ok: "bg-ok/10 text-ok border-ok/30",
    warn: "bg-warn/10 text-warn border-warn/30",
    danger: "bg-danger/10 text-danger border-danger/30",
};
export function Badge({ tone = "neutral", children, className = "" }) {
    return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]} ${className}`}>{children}</span>;
}

export function Stars({ value = 0, size = 14, label }) {
    const rounded = Math.round(value);
    return (
        <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ?? `${value} out of 5 stars`}>
            {Array.from({ length: 5 }, (_, i) => (
                <StarIcon key={i} size={size} aria-hidden="true" className={i < rounded ? "fill-accent text-accent" : "fill-line-strong text-line-strong"} />
            ))}
        </span>
    );
}

export function StoreLogo({ store, size = 44 }) {
    const initials = (store?.name || "?").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    if (store?.logo) {
        return <img src={store.logo} alt="" width={size} height={size} className="shrink-0 rounded-xl object-cover" style={{ width: size, height: size }} />;
    }
    return (
        <span aria-hidden="true" className="grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-accent to-[#b9772a] font-display font-semibold text-on-accent" style={{ width: size, height: size, fontSize: size * 0.36 }}>
            {initials}
        </span>
    );
}

export function PageHeader({ eyebrow, title, text, actions }) {
    return (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
                {eyebrow && <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-accent">{eyebrow}</p>}
                <h1 className="text-3xl font-semibold sm:text-4xl">{title}</h1>
                {text && <p className="mt-2 max-w-2xl text-muted">{text}</p>}
            </div>
            {actions}
        </div>
    );
}

/** Accessible modal dialog: traps initial focus, closes on Escape and backdrop click. */
export function Modal({ title, onClose, children, wide = false }) {
    const ref = useRef(null);
    const titleId = useId();
    useEffect(() => {
        const prev = document.activeElement;
        const first = ref.current?.querySelector("input, select, textarea, button:not([data-close])");
        (first || ref.current)?.focus();
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = "";
            prev?.focus?.();
        };
    }, [onClose]);
    return (
        <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
                className={`card max-h-[92vh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-b-[1.25rem] ${wide ? "sm:max-w-2xl" : "sm:max-w-md"} animate-rise`}>
                <div className="mb-5 flex items-start justify-between gap-4">
                    <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
                    <IconButton label="Close dialog" onClick={onClose} data-close className="-mr-2 -mt-1"><XIcon size={18} /></IconButton>
                </div>
                {children}
            </div>
        </div>
    );
}
