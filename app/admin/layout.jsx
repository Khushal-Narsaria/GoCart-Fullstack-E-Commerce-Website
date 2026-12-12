import AdminLayout from "@/components/dash/AdminLayout";

export const metadata = { title: "Admin" };

export default function Layout({ children }) {
    return <AdminLayout>{children}</AdminLayout>;
}
