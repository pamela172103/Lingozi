import { AdminDashboard } from "@/components/admin/dashboard";

/** Holds no data itself: the browser asks the API, which answers admins only. */
export default function AdminPage() {
  return <AdminDashboard />;
}
