import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireSuperAdmin } from "@/lib/admin/auth-guard";

export const dynamic = "force-dynamic";

export default async function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Layer 2 Security Guard (Server Component):
  // Verifies JWT & PostgreSQL `profiles.role === "super_admin"` before rendering ANY admin HTML.
  const guard = await requireSuperAdmin({
    requireWritable: false,
    requireServiceRole: false,
    rateLimitBucket: "admin-layout",
    maxRequestsPer5Min: 120,
  });

  if (!guard.ok) {
    if (guard.status === 401) {
      redirect("/login?next=/admin");
    }
    redirect("/dashboard");
  }

  return (
    <AdminShell
      actor={guard.actor}
      mode={guard.mode}
      readOnly={guard.readOnly}
    >
      {children}
    </AdminShell>
  );
}
