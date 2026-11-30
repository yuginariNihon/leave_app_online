import { NextRequest, NextResponse } from "next/server";
import { requireHR } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
import { readJson } from "@/lib/core/http";
import { getStaffRoleNames, updateStaffRoles } from "@/lib/services/leaveService";
import { canAssignRole } from "@/lib/policy/roles";

export const runtime = "nodejs";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { session, error } = await requireHR();
    if (error) return error;

    const { id } = await params;
    const { roles } = await readJson<{ roles?: string[] }>(request);

    if (!Array.isArray(roles)) {
      return NextResponse.json({ error: "roles (string[]) is required" }, { status: 400 });
    }

    // ห้ามกำหนด role เกินสิทธิ์ของผู้สั่ง (HR ให้ HR/SUPER_ADMIN/Admin ไม่ได้ รวมตัวเอง)
    const forbiddenRoles = roles.filter((role) => !canAssignRole(session.roles, role));
    if (forbiddenRoles.length > 0) {
      return NextResponse.json(
        { error: `ไม่มีสิทธิ์กำหนดบทบาท ${forbiddenRoles.join(", ")} ให้กับผู้ใช้` },
        { status: 403 },
      );
    }

    // HR cannot modify roles of an existing SUPER_ADMIN or HR account
    if (!session.roles.includes("SUPER_ADMIN")) {
      const targetRoles = await getStaffRoleNames(id);
      const isTargetAdminOrHR = targetRoles.includes("SUPER_ADMIN") || targetRoles.includes("HR");
      if (isTargetAdminOrHR) {
        return NextResponse.json({ error: "HR ไม่ได้รับอนุญาตให้แก้ไขบทบาทสิทธิ์ของระดับบริหารอื่น" }, { status: 403 });
      }
    }

    await updateStaffRoles(id, roles, session.staffId);
    return NextResponse.json({ success: true });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
