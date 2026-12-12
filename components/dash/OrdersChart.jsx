'use client'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "@/lib/hooks";

export default function OrdersChart({ data }) {
    if (!data.length) return <p className="text-sm text-muted">No orders yet.</p>;
    return (
        <figure>
            <div className="h-72 w-full text-xs" role="img" aria-label={`Orders per day: ${data.map((d) => `${d.date} ${d.orders}`).join(", ")}`}>
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
                        <defs>
                            <linearGradient id="ordersFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#e8b04b" stopOpacity={0.35} />
                                <stop offset="100%" stopColor="#e8b04b" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#2e2a26" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="date" stroke="#8a837d" tickLine={false} axisLine={false} />
                        <YAxis allowDecimals={false} stroke="#8a837d" tickLine={false} axisLine={false} />
                        <Tooltip contentStyle={{ background: "#1d1a17", border: "1px solid #2e2a26", borderRadius: 12, color: "#f5f1ea" }}
                            formatter={(v, name) => (name === "revenue" ? [formatMoney(v), "Revenue"] : [v, "Orders"])} />
                        <Area type="monotone" dataKey="orders" stroke="#e8b04b" strokeWidth={2} fill="url(#ordersFill)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
            <figcaption className="mt-2 text-xs text-subtle">Orders per day, excluding cancelled orders.</figcaption>
        </figure>
    );
}
