import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/admin-auth";
import AdminDashboard from "./dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <AdminDashboard
      admin={{
        full_name: String(admin.full_name),
        email: String(admin.email),
        role: String(admin.role),
      }}
    />
  );
}
