import { NextResponse } from "next/server";
import { requireHR } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
import { getAllRoles } from "@/lib/services/leaveService";
import { isElevatedRoleName } from "@/lib/policy/roles";

export const runtime = "nodejs";

export async function GET() {
  try {
    const auth = await requireHR();
    if (auth.error) return auth.error;

    const roles = await getAllRoles();
    // HR ไม่ต้องเห็น role ระดับผู้ดูแลระบบ (ลดการเปิดเผยโครงสร้างสิทธิ์)
    const visibleRoles = auth.session.roles.includes("SUPER_ADMIN")
      ? roles
      : roles.filter((role) => !isElevatedRoleName(role.roleName));

    return NextResponse.json({ data: visibleRoles });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
