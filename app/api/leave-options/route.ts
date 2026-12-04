import { NextResponse } from "next/server";
import {
  getActiveLeaveOptions,
  ensureDefaultLeaveCases,
  DEFAULT_LEAVE_CASE_NAME,
} from "@/lib/services/leaveService";
import { requireAuth } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";

export const runtime = "nodejs";

export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    // เติม "ไม่มีกรณีการลา" ให้ประเภทการลาที่ยังไม่มีกรณี เพื่อให้ยื่นใบลาได้
    await ensureDefaultLeaveCases();

    const data = await getActiveLeaveOptions();

    // ถ้าประเภทไหนมีกรณีจริงแล้ว ไม่ต้องแสดงตัวเลือก "ไม่มีกรณีการลา" ปน
    const typesWithRealCases = new Set(
      data.leaveCases
        .filter((c) => c.label !== DEFAULT_LEAVE_CASE_NAME)
        .map((c) => c.leaveTypeId),
    );
    const leaveCases = data.leaveCases.filter(
      (c) => c.label !== DEFAULT_LEAVE_CASE_NAME || !typesWithRealCases.has(c.leaveTypeId),
    );

    return NextResponse.json(
      { data: { ...data, leaveCases } },
      { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=60" } },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
