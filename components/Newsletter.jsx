'use client'
import { useState } from "react";
import toast from "react-hot-toast";
import { MailIcon } from "lucide-react";
import { errorMessage, getApi } from "@/lib/api";
import { Button } from "./ui";

export default function Newsletter() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(null);

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await (await getApi()).subscribe(email);
            setDone(res.alreadySubscribed ? "You're already on the list." : "You're subscribed. Thanks!");
            toast.success(res.alreadySubscribed ? "Already subscribed" : "Subscribed");
            setEmail("");
        } catch (err) {
            toast.error(errorMessage(err));
        } finally {
            setLoading(false);
        }
    };

    return (
        <section aria-labelledby="newsletter-title" className="card grain relative overflow-hidden px-6 py-12 sm:px-12">
            <div className="grid items-center gap-8 md:grid-cols-2">
                <div>
                    <h2 id="newsletter-title" className="text-2xl font-semibold sm:text-3xl">New drops, once a week.</h2>
                    <p className="mt-2 text-muted">Fresh stores and restocks from independent sellers. No spam; unsubscribe any time.</p>
                </div>
                <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" noValidate={false}>
                    <label htmlFor="newsletter-email" className="sr-only">Email address</label>
                    <div className="flex h-12 flex-1 items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 focus-within:border-accent">
                        <MailIcon size={16} className="text-subtle" aria-hidden="true" />
                        <input id="newsletter-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full bg-transparent text-sm outline-none placeholder:text-subtle" />
                    </div>
                    <Button type="submit" size="lg" loading={loading}>Subscribe</Button>
                </form>
            </div>
            <p aria-live="polite" className="mt-3 text-sm text-ok md:text-right">{done}</p>
        </section>
    );
}
