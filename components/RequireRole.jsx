'use client'
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LockIcon } from "lucide-react";
import { useAppSelector } from "@/lib/store";
import { ButtonLink, Spinner } from "./ui";

/** Client-side guard. The data layer re-checks every role on each call. */
export default function RequireRole({ roles, children }) {
    const { user, status } = useAppSelector((s) => s.auth);
    const router = useRouter();
    const pathname = usePathname();
    useEffect(() => {
        if (status === "ready" && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }, [status, user, router, pathname]);

    if (status !== "ready" || !user) return <Spinner label="Checking your session" className="min-h-[60vh]" />;
    if (!roles.includes(user.role)) {
        return (
            <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-surface-2 text-accent"><LockIcon aria-hidden="true" /></span>
                <h1 className="text-2xl font-semibold">You don't have access to this page</h1>
                <p className="max-w-md text-muted">You're signed in as <b className="text-ink">{user.email}</b> ({user.role}). This area needs the {roles.join(" or ")} role.</p>
                <ButtonLink href="/" variant="secondary">Back to the shop</ButtonLink>
            </div>
        );
    }
    return children;
}
