'use client'
import Link from "next/link";
import { ShoppingBagIcon, Trash2Icon } from "lucide-react";
import { asset } from "@/lib/api";
import { formatMoney } from "@/lib/hooks";
import { deleteItemFromCart } from "@/lib/features/cartSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import Counter from "@/components/Counter";
import OrderSummary from "@/components/OrderSummary";
import { ButtonLink, EmptyState, IconButton, PageHeader, Spinner } from "@/components/ui";

export default function Cart() {
    const { cartItems, total } = useAppSelector((s) => s.cart);
    const { list, status } = useAppSelector((s) => s.product);
    const dispatch = useAppDispatch();
    const byId = new Map(list.map((p) => [p.id, p]));
    const entries = Object.entries(cartItems);

    if (status !== "ready" && status !== "error" && entries.length) return <Spinner label="Loading your cart" />;
    if (!entries.length) {
        return (
            <div className="pt-10">
                <EmptyState icon={ShoppingBagIcon} title="Your cart is empty" text="Find something you'll love from our independent sellers." action={<ButtonLink href="/shop">Browse the shop</ButtonLink>} />
            </div>
        );
    }
    const available = entries.filter(([id]) => byId.get(id)?.inStock);
    const items = available.map(([productId, quantity]) => ({ productId, quantity }));

    return (
        <div className="pt-10">
            <PageHeader eyebrow="Checkout" title="Your cart" text={`${total} item${total === 1 ? "" : "s"}`} />
            <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
                <ul className="flex-1 divide-y divide-line rounded-[1.25rem] border border-line bg-surface">
                    {entries.map(([id, qty]) => {
                        const p = byId.get(id);
                        const unavailable = !p || !p.inStock;
                        return (
                            <li key={id} className="flex items-center gap-4 p-4 sm:p-5">
                                <div className="grid size-20 shrink-0 place-items-center rounded-xl bg-tile p-2 sm:size-24">
                                    {p && <img src={asset(p.images[0])} alt="" className="max-h-full w-auto" />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    {p ? <Link href={`/product?id=${p.id}`} className="font-medium hover:text-accent">{p.name}</Link> : <p className="font-medium">Unavailable product</p>}
                                    <p className="text-xs text-subtle">{p ? `${p.store.name} · ${formatMoney(p.price)} each` : "This listing was removed"}</p>
                                    {unavailable ? <p className="mt-2 text-sm text-warn">No longer available. It won't be included in your order.</p>
                                        : <div className="mt-3 sm:hidden"><Counter productId={id} name={p.name} /></div>}
                                </div>
                                {!unavailable && <div className="hidden sm:block"><Counter productId={id} name={p.name} /></div>}
                                <p className="hidden w-24 text-right font-display font-medium tabular-nums sm:block">{p && !unavailable ? formatMoney(p.price * qty) : "—"}</p>
                                <IconButton label={`Remove ${p?.name ?? "item"} from cart`} onClick={() => dispatch(deleteItemFromCart({ productId: id }))} className="hover:text-danger">
                                    <Trash2Icon size={17} />
                                </IconButton>
                            </li>
                        );
                    })}
                </ul>
                <OrderSummary items={items} />
            </div>
        </div>
    );
}
