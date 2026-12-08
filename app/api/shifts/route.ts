import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
import { getActiveShifts } from "@/lib/services/master-data/masterDataService";
import type { ShiftOption } from "@/lib/schemas";

export const runtime = "nodejs";

/**
 * กะที่เปิดใช้งาน — ใช้เติมตัวเลือกในฟอร์มลาเท่านั้น
 * (กะไม่ถูกบันทึกกับใบลา และไม่ผูกกับพนักงาน)
 */
export async function GET() {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const shifts = await getActiveShifts();
    const data: ShiftOption[] = shifts.map((shift) => ({
      id: shift.shiftId,
      label: `${shift.shiftName} (${shift.startTime}–${shift.endTime})`,
      startTime: shift.startTime,
      endTime: shift.endTime,
    }));

    return NextResponse.json(
      { data },
      { headers: { "Cache-Control": "private, max-age=300, stale-while-revalidate=60" } },
    );
  } catch (error) {
    return apiErrorResponse(error);
  }
}
