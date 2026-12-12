import { MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";
import { formatDate } from "@/lib/hooks";
import { Badge, StoreLogo } from "../ui";

const tone = { pending: "warn", approved: "ok", rejected: "danger" };

export default function StoreCard({ store, children }) {
    return (
        <article className="card flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
            <StoreLogo store={store} size={56} />
            <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{store.name}</h2>
                    <span className="text-sm text-subtle">@{store.username}</span>
                    <Badge tone={tone[store.status]}>{store.status}</Badge>
                    {store.status === "approved" && <Badge tone={store.isActive ? "accent" : "neutral"}>{store.isActive ? "active" : "inactive"}</Badge>}
                </div>
                <p className="mt-2 max-w-2xl text-sm text-muted">{store.description}</p>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-subtle">
                    <li className="flex items-center gap-1.5"><MapPinIcon size={13} aria-hidden="true" />{store.address}</li>
                    <li className="flex items-center gap-1.5"><PhoneIcon size={13} aria-hidden="true" />{store.contact}</li>
                    <li className="flex items-center gap-1.5"><MailIcon size={13} aria-hidden="true" />{store.email}</li>
                </ul>
                <p className="mt-3 text-xs text-subtle">Applied {formatDate(store.createdAt)}{store.owner ? ` by ${store.owner.name} (${store.owner.email})` : ""}</p>
            </div>
            {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
        </article>
    );
}
