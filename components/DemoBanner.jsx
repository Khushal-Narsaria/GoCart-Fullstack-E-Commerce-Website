'use client'
import { useEffect, useState } from "react";
import { InfoIcon, XIcon } from "lucide-react";
import { DATA_MODE } from "@/lib/api";
import { resetLocalData } from "@/lib/data/local";

const KEY = "gearloft:demo-banner-dismissed";

/** Honest notice: on GitHub Pages all data lives in this browser. */
export default function DemoBanner() {
    const [show, setShow] = useState(false);
    useEffect(() => setShow(DATA_MODE === "local" && !localStorage.getItem(KEY)), []);
    if (!show) return null;
    const reset = () => {
        if (!window.confirm("Reset the demo? This clears every account, store, order and cart you created in this browser.")) return;
        resetLocalData(localStorage);
        localStorage.removeItem("gearloft:cart:v1");
        window.location.reload();
    };
    return (
        <div className="border-b border-line bg-surface text-xs text-muted">
            <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6">
                <InfoIcon size={14} className="shrink-0 text-accent" aria-hidden="true" />
                <p className="flex-1">
                    Live demo: data is stored in your browser only. Try <b className="text-ink">shopper@gearloft.demo</b> / <b className="text-ink">demo-shopper-1</b>.{" "}
                    <button type="button" onClick={reset} className="underline underline-offset-2 hover:text-ink">Reset demo data</button>
                </p>
                <button type="button" aria-label="Dismiss demo notice" className="rounded p-1 hover:text-ink" onClick={() => { localStorage.setItem(KEY, "1"); setShow(false); }}>
                    <XIcon size={14} />
                </button>
            </div>
        </div>
    );
}
