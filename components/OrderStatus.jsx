import { STATUS_LABEL } from "@/lib/hooks";
import { Badge } from "./ui";

const tone = { ORDER_PLACED: "accent", PROCESSING: "warn", SHIPPED: "warn", DELIVERED: "ok", CANCELLED: "danger" };
const steps = ["ORDER_PLACED", "PROCESSING", "SHIPPED", "DELIVERED"];

export function StatusBadge({ status }) {
    return <Badge tone={tone[status]}>{STATUS_LABEL[status]}</Badge>;
}

export function StatusTrack({ status }) {
    if (status === "CANCELLED") return <StatusBadge status={status} />;
    const at = steps.indexOf(status);
    return (
        <ol className="flex items-center gap-2" aria-label={`Order status: ${STATUS_LABEL[status]}`}>
            {steps.map((s, i) => (
                <li key={s} className="flex items-center gap-2">
                    <span className={`h-1.5 w-8 rounded-full sm:w-12 ${i <= at ? "bg-accent" : "bg-line"}`} aria-hidden="true" />
                    <span className={`hidden text-xs md:inline ${i === at ? "text-ink" : "text-subtle"}`}>{STATUS_LABEL[s]}</span>
                </li>
            ))}
        </ol>
    );
}
