'use client'
import { ImagePlusIcon, XIcon } from "lucide-react";
import toast from "react-hot-toast";
import { asset } from "@/lib/api";
import { fileToDataUrl } from "@/lib/hooks";

/** Pick up to `max` images; stores compact data URLs. */
export default function ImagePicker({ label, images, onChange, max = 4, idPrefix = "img" }) {
    const add = async (e) => {
        const files = [...(e.target.files || [])].slice(0, max - images.length);
        e.target.value = "";
        try {
            const urls = await Promise.all(files.map((f) => fileToDataUrl(f)));
            onChange([...images, ...urls]);
        } catch (err) {
            toast.error(err.message);
        }
    };
    return (
        <fieldset>
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <div className="flex flex-wrap gap-3">
                {images.map((src, i) => (
                    <div key={i} className="relative grid size-24 place-items-center rounded-xl bg-tile p-2">
                        <img src={asset(src)} alt={`${label} ${i + 1}`} className="max-h-full" />
                        <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(images.filter((_, j) => j !== i))}
                            className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full border border-line bg-surface text-muted hover:text-danger"><XIcon size={13} /></button>
                    </div>
                ))}
                {images.length < max && (
                    <label htmlFor={`${idPrefix}-input`} className="grid size-24 place-items-center rounded-xl border border-dashed border-line-strong text-muted hover:border-accent hover:text-accent focus-within:border-accent">
                        <span className="flex flex-col items-center gap-1 text-xs"><ImagePlusIcon size={20} aria-hidden="true" />Upload</span>
                        <input id={`${idPrefix}-input`} type="file" accept="image/png,image/jpeg,image/webp" multiple={max > 1} onChange={add} className="sr-only" />
                    </label>
                )}
            </div>
            <p className="mt-2 text-xs text-subtle">PNG, JPG or WebP. Images are resized in your browser before saving.</p>
        </fieldset>
    );
}
