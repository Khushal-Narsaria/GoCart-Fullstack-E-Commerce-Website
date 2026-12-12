import { Inter, Space_Grotesk } from "next/font/google";
import Providers from "@/app/Providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata = {
    title: { default: "Gearloft — independent tech marketplace", template: "%s · Gearloft" },
    description: "A multi-vendor marketplace for considered tech. Verified sellers, honest prices, one checkout.",
};

export const viewport = { themeColor: "#0c0a09", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
    return (
        <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
            <body className="min-h-screen antialiased">
                <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent">
                    Skip to content
                </a>
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
