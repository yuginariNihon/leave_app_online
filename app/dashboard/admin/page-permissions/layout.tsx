import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Server-side guard สำหรับ `/dashboard/admin/page-permissions` (defense in depth)
 *
 * หน้าเป็น client component ล้วน — ถ้าไม่มี guard ที่นี่ การป้องกันจะขึ้นกับ proxy
 * เพียงชั้นเดียว
 */
export default async function AdminPagePermissionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user?.staffId) redirect("/login");
  if (!user.roles.includes("SUPER_ADMIN")) redirect("/dashboard");

  return <>{children}</>;
}
