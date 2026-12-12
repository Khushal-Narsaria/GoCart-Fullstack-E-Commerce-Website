import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DemoBanner from "@/components/DemoBanner";

export default function PublicLayout({ children }) {
    return (
        <>
            <DemoBanner />
            <Navbar />
            <main id="main" className="mx-auto w-full max-w-7xl px-4 sm:px-6">{children}</main>
            <Footer />
        </>
    );
}
