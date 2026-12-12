'use client'
import { useState } from "react";
import { StarIcon } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { Button, Field, Modal } from "./ui";

export default function RatingModal({ target, onClose, onSaved }) {
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            await (await getApi()).rateProduct({ orderId: target.orderId, productId: target.productId, rating, review });
            toast.success("Thanks for your review");
            onSaved();
        } catch (err) {
            setError(errorMessage(err));
            setSaving(false);
        }
    };

    return (
        <Modal title={`Review ${target.name}`} onClose={onClose}>
            <form onSubmit={submit} className="grid gap-5">
                <fieldset>
                    <legend className="mb-2 text-sm font-medium">Your rating</legend>
                    <div className="flex gap-1" role="radiogroup">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="rounded-lg p-1">
                                <StarIcon size={30} className={n <= rating ? "fill-accent text-accent" : "text-line-strong"} />
                            </button>
                        ))}
                    </div>
                </fieldset>
                <Field as="textarea" label="Your review" rows={4} value={review} onChange={(e) => setReview(e.target.value)} required minLength={5} maxLength={1000} hint="What did you like? What could be better?" />
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <Button type="submit" loading={saving} disabled={!rating}>Submit review</Button>
            </form>
        </Modal>
    );
}
