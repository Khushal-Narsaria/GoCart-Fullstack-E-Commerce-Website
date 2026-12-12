'use client'
import { useState } from "react";
import toast from "react-hot-toast";
import { errorMessage, getApi } from "@/lib/api";
import { Button, Field, Modal } from "./ui";

const empty = { name: "", email: "", street: "", city: "", state: "", zip: "", country: "", phone: "" };

export default function AddressModal({ onClose, onSaved, defaults = {} }) {
    const [form, setForm] = useState({ ...empty, ...defaults });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const set = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError("");
        try {
            const address = await (await getApi()).addAddress(form);
            toast.success("Address saved");
            onSaved(address);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal title="Add a delivery address" onClose={onClose}>
            <form onSubmit={submit} className="grid gap-4">
                <Field label="Full name" name="name" value={form.name} onChange={set} required autoComplete="name" />
                <Field label="Email" type="email" name="email" value={form.email} onChange={set} required autoComplete="email" />
                <Field label="Street address" name="street" value={form.street} onChange={set} required autoComplete="street-address" />
                <div className="grid grid-cols-2 gap-4">
                    <Field label="City" name="city" value={form.city} onChange={set} required autoComplete="address-level2" />
                    <Field label="State / region" name="state" value={form.state} onChange={set} required autoComplete="address-level1" />
                    <Field label="ZIP / postal code" name="zip" value={form.zip} onChange={set} required autoComplete="postal-code" />
                    <Field label="Country" name="country" value={form.country} onChange={set} required autoComplete="country-name" />
                </div>
                <Field label="Phone" type="tel" name="phone" value={form.phone} onChange={set} required autoComplete="tel" />
                {error && <p role="alert" className="text-sm text-danger">{error}</p>}
                <Button type="submit" loading={saving} className="mt-2">Save address</Button>
            </form>
        </Modal>
    );
}
