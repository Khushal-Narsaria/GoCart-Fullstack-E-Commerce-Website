import SellerLayout from "@/components/dash/SellerLayout";

export const metadata = { title: "Seller dashboard" };

export default function Layout({ children }) {
    return <SellerLayout>{children}</SellerLayout>;
}
