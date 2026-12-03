import { describe, expect, it } from "vitest";
import { LeaveStatus } from "@/lib/generated/prisma/client";
import {
  buildLeaveReportExportWhere,
  buildLeaveReportWhere,
} from "@/lib/services/leave/report";

describe("buildLeaveReportExportWhere", () => {
  it("ส่งออกเฉพาะใบที่อนุมัติแล้ว (approved)", () => {
    const where = buildLeaveReportExportWhere({});

    expect(where.leave_status).toEqual({ in: [LeaveStatus.approved] });
  });

  it("ยังคงตัวกรองแผนก/ประเภทลา/ช่วงวัน/ค้นหาเหมือนหน้ารายการ", () => {
    const where = buildLeaveReportExportWhere({
      search: "EMP",
      departmentId: "dept-1",
      leaveTypeId: "type-1",
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });

    expect(where.leave_status).toEqual({ in: [LeaveStatus.approved] });
    expect(where.leave_type_id).toBe("type-1");
    expect(where.staff).toMatchObject({
      department_id: "dept-1",
      OR: [
        { staff_code: { contains: "EMP", mode: "insensitive" } },
        { name: { contains: "EMP", mode: "insensitive" } },
      ],
    });
    expect(where.start_date).toMatchObject({
      gte: new Date("2026-12-01T00:00:00.000Z"),
      lte: new Date("2026-12-31T23:59:59.999Z"),
    });
  });

  it("หน้ารายการยังคงแสดง approved/rejected/cancelled เหมือนเดิม", () => {
    const where = buildLeaveReportWhere({});

    expect(where.leave_status).toEqual({
      in: [LeaveStatus.approved, LeaveStatus.rejected, LeaveStatus.cancelled],
    });
  });
});
