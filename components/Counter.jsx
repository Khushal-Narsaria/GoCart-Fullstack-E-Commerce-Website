'use client'
import { MinusIcon, PlusIcon } from "lucide-react";
import { addToCart, MAX_QTY, removeFromCart } from "@/lib/features/cartSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store";

export default function Counter({ productId, name = "item" }) {
    const qty = useAppSelector((s) => s.cart.cartItems[productId] || 0);
    const dispatch = useAppDispatch();
    return (
        <div className="inline-flex h-10 items-center rounded-xl border border-line bg-surface-2">
            <button type="button" aria-label={`Decrease quantity of ${name}`} onClick={() => dispatch(removeFromCart({ productId }))} className="grid h-full w-10 place-items-center text-muted hover:text-ink"><MinusIcon size={15} /></button>
            <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite" aria-label={`Quantity ${qty}`}>{qty}</span>
            <button type="button" aria-label={`Increase quantity of ${name}`} disabled={qty >= MAX_QTY} onClick={() => dispatch(addToCart({ productId }))} className="grid h-full w-10 place-items-center text-muted hover:text-ink disabled:opacity-40"><PlusIcon size={15} /></button>
        </div>
    );
}
