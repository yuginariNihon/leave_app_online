import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Server-side guard สำหรับทุกหน้าใต้ `/dashboard/admin/roles` (defense in depth)
 *
 * proxy ตรวจสิทธิ์ระดับหน้าให้แล้วชั้นหนึ่ง แต่การเช็คที่นี่ทำให้หน้าไม่ถูก render
 * เลยแม้ proxy ถูก bypass หรือ path หลุดจาก `PAGE_KEY_BY_PREFIX`
 */
export default async function AdminRolesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user?.staffId) redirect("/login");
  if (!user.roles.includes("SUPER_ADMIN")) redirect("/dashboard");

  return <>{children}</>;
}
