'use client'
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { errorMessage } from "@/lib/api";
import { DEMO_ACCOUNTS } from "@/lib/data/seed";
import { signIn, signUp } from "@/lib/features/authSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { Button, Field } from "@/components/ui";

const home = { admin: "/admin", seller: "/store", customer: "/" };

function safeNext(next) {
    return next && next.startsWith("/") && !next.startsWith("//") && next !== "/login" ? next : null;
}

function LoginForm() {
    const params = useSearchParams();
    const next = safeNext(params.get("next"));
    const [mode, setMode] = useState(params.get("mode") === "signup" ? "signup" : "signin");
    const [form, setForm] = useState({ name: "", email: "", password: "", role: "customer" });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const dispatch = useAppDispatch();
    const router = useRouter();
    const user = useAppSelector((s) => s.auth.user);

    useEffect(() => { if (user && !loading) router.replace(next || home[user.role]); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });
    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const u = await dispatch(mode === "signin" ? signIn({ email: form.email, password: form.password }) : signUp(form)).unwrap();
            toast.success(mode === "signin" ? `Welcome back, ${u.name.split(" ")[0]}` : "Account created");
            router.replace(next || (mode === "signup" && u.role === "seller" ? "/create-store" : home[u.role]));
        } catch (err) {
            setError(errorMessage(err));
            setLoading(false);
        }
    };

    const tab = (m, label) => (
        <button type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setError(""); }}
            className={`flex-1 rounded-lg py-2 text-sm font-medium ${mode === m ? "bg-surface-2 text-ink" : "text-muted hover:text-ink"}`}>{label}</button>
    );

    return (
        <div className="mx-auto grid max-w-5xl gap-8 py-14 lg:grid-cols-[1fr_0.9fr]">
            <div className="card p-6 sm:p-8">
                <h1 className="text-3xl font-semibold">{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
                <p className="mt-2 text-sm text-muted">{mode === "signin" ? "Sign in to check out, track orders or manage your store." : "Shop from independent sellers, or open a store of your own."}</p>
                <div role="tablist" aria-label="Sign in or sign up" className="mt-6 flex gap-1 rounded-xl border border-line p-1">
                    {tab("signin", "Sign in")}{tab("signup", "Create account")}
                </div>
                <form onSubmit={submit} className="mt-6 grid gap-4">
                    {mode === "signup" && <Field label="Name" name="name" value={form.name} onChange={set} required autoComplete="name" />}
                    <Field label="Email" type="email" name="email" value={form.email} onChange={set} required autoComplete="email" />
                    <Field label="Password" type="password" name="password" value={form.password} onChange={set} required minLength={mode === "signup" ? 8 : undefined}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"} hint={mode === "signup" ? "At least 8 characters." : undefined} />
                    {mode === "signup" && (
                        <fieldset>
                            <legend className="mb-2 text-sm font-medium">I want to</legend>
                            <div className="grid grid-cols-2 gap-2">
                                {[["customer", "Shop"], ["seller", "Sell"]].map(([v, l]) => (
                                    <label key={v} className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm ${form.role === v ? "border-accent bg-accent/5" : "border-line"}`}>
                                        <input type="radio" name="role" value={v} checked={form.role === v} onChange={set} className="accent-[#e8b04b]" /> {l}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    )}
                    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                    <Button type="submit" size="lg" loading={loading}>{mode === "signin" ? "Sign in" : "Create account"}</Button>
                </form>
            </div>
            <aside className="card grain p-6 sm:p-8" aria-labelledby="demo-title">
                <h2 id="demo-title" className="text-lg font-semibold">Demo accounts</h2>
                <p className="mt-1 text-sm text-muted">Pick one to fill the form. These exist only in the demo data.</p>
                <ul className="mt-5 space-y-2">
                    {DEMO_ACCOUNTS.map((a) => (
                        <li key={a.email}>
                            <button type="button" onClick={() => { setMode("signin"); setForm({ ...form, email: a.email, password: a.password }); }}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-2 px-4 py-3 text-left hover:border-accent">
                                <span><span className="block text-sm font-medium">{a.name}</span><span className="block text-xs text-subtle">{a.email}</span></span>
                                <span className="rounded-full bg-bg px-2 py-0.5 text-xs capitalize text-accent">{a.id === "usr_pending" ? "pending seller" : a.role}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </aside>
        </div>
    );
}

export default function LoginPage() {
    return <Suspense><LoginForm /></Suspense>;
}
