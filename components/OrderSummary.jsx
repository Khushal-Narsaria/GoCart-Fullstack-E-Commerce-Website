'use client'
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlusIcon, TicketPercentIcon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { formatMoney } from "@/lib/hooks";
import { clearCart } from "@/lib/features/cartSlice";
import { fetchProducts } from "@/lib/features/productSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import AddressModal from "./AddressModal";
import { Button, ButtonLink } from "./ui";

export default function OrderSummary({ items }) {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const user = useAppSelector((s) => s.auth.user);
    const [addresses, setAddresses] = useState([]);
    const [addressId, setAddressId] = useState("");
    const [showAddress, setShowAddress] = useState(false);
    const [couponInput, setCouponInput] = useState("");
    const [coupon, setCoupon] = useState("");
    const [couponError, setCouponError] = useState("");
    const [quote, setQuote] = useState(null);
    const [placing, setPlacing] = useState(false);
    const [applying, setApplying] = useState(false);
    const itemsKey = JSON.stringify(items);

    useEffect(() => {
        if (!user) return;
        getApi().then((api) => api.listAddresses()).then((list) => {
            setAddresses(list);
            setAddressId((cur) => cur || list[0]?.id || "");
        }).catch(() => {});
    }, [user]);

    // Totals always come from the data layer's pricing, not from the page.
    useEffect(() => {
        let cancelled = false;
        getApi().then((api) => api.quote(items, coupon || undefined))
            .then((q) => !cancelled && setQuote(q))
            .catch((e) => {
                if (cancelled) return;
                setCoupon("");
                setCouponError(errorMessage(e));
            });
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [itemsKey, coupon, user?.id]);

    const applyCoupon = async (e) => {
        e.preventDefault();
        const code = couponInput.trim().toUpperCase();
        if (!code) return;
        setApplying(true);
        setCouponError("");
        try {
            const q = await (await getApi()).quote(items, code);
            setQuote(q);
            setCoupon(code);
            setCouponInput("");
            toast.success(`${code} applied: ${q.coupon.discount}% off`);
        } catch (err) {
            setCouponError(errorMessage(err));
        } finally {
            setApplying(false);
        }
    };

    const placeOrder = async () => {
        if (!addressId) return toast.error("Add a delivery address first");
        setPlacing(true);
        try {
            const orders = await (await getApi()).placeOrder({ items, addressId, couponCode: coupon || undefined, paymentMethod: "COD" });
            dispatch(clearCart());
            dispatch(fetchProducts());
            toast.success(orders.length > 1 ? `Order placed with ${orders.length} sellers` : "Order placed");
            router.push("/orders?placed=1");
        } catch (err) {
            toast.error(errorMessage(err));
            setPlacing(false);
        }
    };

    return (
        <aside aria-labelledby="summary-title" className="card h-fit w-full p-6 lg:sticky lg:top-24 lg:w-96">
            <h2 id="summary-title" className="text-lg font-semibold">Order summary</h2>

            {user ? (
                <div className="mt-5 border-b border-line pb-5">
                    <label htmlFor="address" className="text-sm font-medium">Deliver to</label>
                    {addresses.length > 0 ? (
                        <select id="address" className="field mt-2" value={addressId} onChange={(e) => setAddressId(e.target.value)}>
                            {addresses.map((a) => <option key={a.id} value={a.id}>{a.name}, {a.street}, {a.city} {a.zip}</option>)}
                        </select>
                    ) : <p className="mt-2 text-sm text-muted">No saved addresses yet.</p>}
                    <button type="button" onClick={() => setShowAddress(true)} className="mt-2 inline-flex items-center gap-1 text-sm text-accent hover:text-accent-strong">
                        <PlusIcon size={15} aria-hidden="true" /> Add address
                    </button>
                </div>
            ) : null}

            <div className="mt-5 border-b border-line pb-5">
                <p className="text-sm font-medium">Payment</p>
                <p className="mt-1 text-sm text-muted">Cash on delivery. Online card payments aren't enabled in this demo.</p>
            </div>

            <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{quote ? formatMoney(quote.subtotal) : "…"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Shipping</dt><dd>Free</dd></div>
                {quote?.coupon && (
                    <div className="flex justify-between text-ok"><dt>Coupon {quote.coupon.code} (−{quote.coupon.discount}%)</dt><dd className="tabular-nums">−{formatMoney(quote.discount)}</dd></div>
                )}
                <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display tabular-nums">{quote ? formatMoney(quote.total) : "…"}</dd></div>
            </dl>

            {user && (coupon ? (
                <div className="mt-4 flex items-center justify-between rounded-xl border border-ok/30 bg-ok/5 px-3 py-2 text-sm">
                    <span className="flex items-center gap-2"><TicketPercentIcon size={16} className="text-ok" aria-hidden="true" />{coupon}</span>
                    <button type="button" aria-label={`Remove coupon ${coupon}`} onClick={() => setCoupon("")} className="rounded p-1 text-muted hover:text-ink"><XIcon size={15} /></button>
                </div>
            ) : (
                <form onSubmit={applyCoupon} className="mt-4">
                    <label htmlFor="coupon" className="sr-only">Coupon code</label>
                    <div className="flex gap-2">
                        <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Coupon code" className="field uppercase" aria-invalid={couponError ? true : undefined} aria-describedby={couponError ? "coupon-err" : undefined} />
                        <Button type="submit" variant="secondary" loading={applying}>Apply</Button>
                    </div>
                    {couponError && <p id="coupon-err" role="alert" className="mt-2 text-xs text-danger">{couponError}</p>}
                </form>
            ))}

            {user ? (
                <Button className="mt-6 w-full" size="lg" loading={placing} disabled={!quote || quote.lines.length === 0} onClick={placeOrder}>
                    Place order · {quote ? formatMoney(quote.total) : ""}
                </Button>
            ) : (
                <ButtonLink href="/login?next=/cart" className="mt-6 w-full" size="lg">Sign in to check out</ButtonLink>
            )}
            <p className="mt-3 text-center text-xs text-subtle">By placing an order you agree this is a demo. <Link href="/shop" className="underline">Keep shopping</Link></p>

            {showAddress && (
                <AddressModal
                    defaults={{ name: user?.name, email: user?.email }}
                    onClose={() => setShowAddress(false)}
                    onSaved={(a) => { setAddresses((l) => [a, ...l]); setAddressId(a.id); setShowAddress(false); }}
                />
            )}
        </aside>
    );
}
