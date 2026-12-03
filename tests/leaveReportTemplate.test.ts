import { describe, expect, it } from "vitest";
import {
  LEAVE_REPORT_TEMPLATE_COLUMNS,
  buildLeaveReportTemplateCells,
  formatReportDate,
  formatReportDateTime,
  type LeaveReportExportRow,
} from "@/lib/services/leave/report-template";

/** ลำดับคอลัมน์ตาม template ที่ผู้ใช้ส่งมา (57 คอลัมน์) */
const TEMPLATE = [
  "Document",
  "DocumentDate",
  "Employee",
  "Period",
  "FromDateLeave",
  "ToDateLeave",
  "Half",
  "HalfType",
  "Type",
  "InTime",
  "OutTime",
  "QtyDay",
  "QtyHrs",
  "QtyMins",
  "QtyOverDay",
  "QtyOverHrs",
  "QtyOverMins",
  "Leave",
  "Paid",
  "Medical",
  "Approved",
  "Approved2",
  "Comment",
  "UserId",
  "COMID",
  "Months",
  "Years",
  "StatusMail",
  "flag",
  "LeaveRequestStatus",
  "LeaveRequestComment",
  "LeaveRequestUser",
  "LeaveRequestDate",
  "LeaveReviewStatus",
  "LeaveReviewComment",
  "LeaveReviewUser",
  "LeaveReviewDate",
  "LeaveApproveStatus",
  "LeaveApproveComment",
  "LeaveApproveUser",
  "LeaveApproveDate",
  "LeaveRecheckStatus",
  "LeaveRecheckComment",
  "LeaveRecheckUser",
  "LeaveRecheckDate",
  "CreateBy",
  "ModifyBy",
  "CreateDate",
  "ModifyDate",
  "rowguid",
  "AttachFile",
  "PaidRate",
  "NoScan",
  "Time1",
  "Time2",
  "Time3",
  "Time4",
];

const baseRow: LeaveReportExportRow = {
  leaveId: "11111111-2222-3333-4444-555555555555",
  leaveNo: "LV-2026-0001",
  staffCode: "EMP001",
  staffName: "สมชาย ใจดี",
  leaveTypeName: "ลาป่วย",
  leaveCaseName: "ลาป่วยมีใบรับรอง",
  isPaid: true,
  startDate: "2026-12-01T00:00:00.000Z",
  endDate: "2026-12-02T00:00:00.000Z",
  totalDays: "2.00",
  leaveMode: "day",
  leavePeriod: "full_day",
  startTime: null,
  endTime: null,
  hours: null,
  status: "approved",
  reason: "ปวดหัว",
  cancelReason: null,
  requestedAt: "2026-12-01T03:04:05.000Z",
  createdAt: "2026-12-01T03:04:05.000Z",
  updatedAt: "2026-12-02T09:08:07.000Z",
  approvals: [],
  attachmentNames: [],
};

function cells(row: Partial<LeaveReportExportRow> = {}): Record<string, string> {
  const values = buildLeaveReportTemplateCells({ ...baseRow, ...row });
  return Object.fromEntries(
    LEAVE_REPORT_TEMPLATE_COLUMNS.map((column, index) => [column, values[index]]),
  );
}

describe("LEAVE_REPORT_TEMPLATE_COLUMNS", () => {
  it("ตรงกับ template 57 คอลัมน์และลำดับไม่สลับ", () => {
    expect(LEAVE_REPORT_TEMPLATE_COLUMNS).toHaveLength(57);
    expect([...LEAVE_REPORT_TEMPLATE_COLUMNS]).toEqual(TEMPLATE);
  });
});

describe("buildLeaveReportTemplateCells — คอลัมน์", () => {
  it("คืน 57 เซลล์เสมอ", () => {
    expect(buildLeaveReportTemplateCells(baseRow)).toHaveLength(57);
  });
});

describe("buildLeaveReportTemplateCells — ข้อมูลทั่วไป", () => {
  it("map เอกสาร พนักงาน ช่วงวัน และรหัสผู้ใช้", () => {
    const row = cells();

    expect(row.Document).toBe("LV-2026-0001");
    expect(row.DocumentDate).toBe("01/12/2026 03:04:05");
    expect(row.Employee).toBe("สมชาย ใจดี");
    expect(row.UserId).toBe("EMP001");
    expect(row.FromDateLeave).toBe("01/12/2026");
    expect(row.ToDateLeave).toBe("02/12/2026");
    expect(row.Period).toBe("12/2026");
    expect(row.Months).toBe("12");
    expect(row.Years).toBe("2026");
  });

  it("ใช้ leave_id เป็น Document เมื่อไม่มีเลขที่ใบลา", () => {
    expect(
      cells({ leaveNo: null, leaveId: "abcdef12-0000-0000-0000-000000000000" }).Document,
    ).toBe("LV-ABCDEF12");
  });

  it("ใช้ start_date แทน end_date ที่ว่าง", () => {
    expect(cells({ endDate: null }).ToDateLeave).toBe("01/12/2026");
  });

  it("map ประเภทการลา, เคส, การจ่ายเงิน และสถานะ", () => {
    const row = cells();

    expect(row.Leave).toBe("ลาป่วย");
    expect(row.Type).toBe("ลาป่วยมีใบรับรอง");
    expect(row.Paid).toBe("1");
    expect(row.Approved).toBe("1");
    expect(row.LeaveRequestStatus).toBe("approved");
    expect(row.Comment).toBe("ปวดหัว");
    expect(row.LeaveRequestComment).toBe("ปวดหัว");
    expect(row.LeaveRequestUser).toBe("สมชาย ใจดี");
  });

  it("LeaveType ที่ไม่จ่ายเงิน → Paid = 0", () => {
    expect(cells({ isPaid: false }).Paid).toBe("0");
  });

  it("ใช้ cancel_reason เป็น Comment เมื่อเป็นใบที่ถูกยกเลิกและไม่มีเหตุผลการลา", () => {
    const row = cells({ reason: null, cancelReason: "ยกเลิกเพราะลาซ้ำ", status: "cancelled" });

    expect(row.Comment).toBe("ยกเลิกเพราะลาซ้ำ");
    expect(row.Approved).toBe("0");
  });

  it("วันที่สร้าง/แก้ไข, rowguid และไฟล์แนบ", () => {
    const row = cells({ attachmentNames: ["ใบรับรอง.pdf", "สลิป.png"] });

    expect(row.CreateDate).toBe("01/12/2026 03:04:05");
    expect(row.ModifyDate).toBe("02/12/2026 09:08:07");
    expect(row.rowguid).toBe(baseRow.leaveId);
    expect(row.AttachFile).toBe("ใบรับรอง.pdf; สลิป.png");
    expect(row.CreateBy).toBe("สมชาย ใจดี");
    // ยังไม่มีผู้อนุมัติ → ModifyBy fallback เป็นผู้ลา
    expect(row.ModifyBy).toBe("สมชาย ใจดี");
  });
});

describe("buildLeaveReportTemplateCells — ครึ่งวัน", () => {
  it("ลาเต็มวัน → Half 0, HalfType ว่าง", () => {
    const row = cells({ leavePeriod: "full_day" });

    expect(row.Half).toBe("0");
    expect(row.HalfType).toBe("");
  });

  it("ลาครึ่งวันเช้า → Half 1, HalfType M", () => {
    const row = cells({ leavePeriod: "morning", totalDays: "0.50" });

    expect(row.Half).toBe("1");
    expect(row.HalfType).toBe("M");
    expect(row.QtyDay).toBe("0.50");
  });

  it("ลาครึ่งวันบ่าย → Half 1, HalfType A", () => {
    const row = cells({ leavePeriod: "afternoon" });

    expect(row.Half).toBe("1");
    expect(row.HalfType).toBe("A");
  });
});

describe("buildLeaveReportTemplateCells — รายชั่วโมง", () => {
  it("แยกชั่วโมงเป็น QtyHrs/QtyMins และเก็บ InTime/OutTime", () => {
    const row = cells({
      leaveMode: "hour",
      hours: "2.50",
      startTime: "09:00",
      endTime: "11:30",
      totalDays: "0.31",
    });

    expect(row.InTime).toBe("09:00");
    expect(row.OutTime).toBe("11:30");
    expect(row.QtyDay).toBe("0");
    expect(row.QtyHrs).toBe("2");
    expect(row.QtyMins).toBe("30");
  });

  it("ปัดเศษนาที เช่น 1.33 ชม. → 1 ชม. 20 นาที", () => {
    const row = cells({ leaveMode: "hour", hours: "1.33", startTime: "09:00", endTime: "10:20" });

    expect(row.QtyHrs).toBe("1");
    expect(row.QtyMins).toBe("20");
  });

  it("โหมดรายวัน → QtyHrs/QtyMins = 0 และ InTime/OutTime ว่าง", () => {
    const row = cells({ leaveMode: "day", hours: null, startTime: "09:00", endTime: "17:00" });

    expect(row.InTime).toBe("");
    expect(row.OutTime).toBe("");
    expect(row.QtyHrs).toBe("0");
    expect(row.QtyMins).toBe("0");
    expect(row.QtyDay).toBe("2.00");
  });
});

describe("buildLeaveReportTemplateCells — workflow อนุมัติ", () => {
  const approvals = [
    {
      level: 1,
      status: "approved",
      comment: "ตรวจแล้ว",
      approverName: "หัวหน้า ก",
      actedAt: "2026-12-01T05:00:00.000Z",
    },
    {
      level: 2,
      status: "approved",
      comment: "เห็นชอบ",
      approverName: "ผู้จัดการ ข",
      actedAt: "2026-12-02T05:00:00.000Z",
    },
    {
      level: 3,
      status: "pending",
      comment: null,
      approverName: null,
      actedAt: null,
    },
  ];

  it("map level 1 → Review, level 2 → Approve, level 3 → Recheck", () => {
    const row = cells({ approvals });

    expect(row.LeaveReviewStatus).toBe("approved");
    expect(row.LeaveReviewComment).toBe("ตรวจแล้ว");
    expect(row.LeaveReviewUser).toBe("หัวหน้า ก");
    expect(row.LeaveReviewDate).toBe("01/12/2026 05:00:00");

    expect(row.LeaveApproveStatus).toBe("approved");
    expect(row.LeaveApproveComment).toBe("เห็นชอบ");
    expect(row.LeaveApproveUser).toBe("ผู้จัดการ ข");
    expect(row.LeaveApproveDate).toBe("02/12/2026 05:00:00");

    expect(row.LeaveRecheckStatus).toBe("pending");
    expect(row.LeaveRecheckComment).toBe("");
    expect(row.LeaveRecheckUser).toBe("");
    expect(row.LeaveRecheckDate).toBe("");
  });

  it("Approved2 = 1 เมื่อมีขั้น level ≥ 2 ที่อนุมัติแล้ว", () => {
    expect(cells({ approvals }).Approved2).toBe("1");
    expect(cells({ approvals: approvals.slice(0, 1) }).Approved2).toBe("0");
  });

  it("ModifyBy = ผู้อนุมัติคนล่าสุดที่ลงมือ", () => {
    expect(cells({ approvals }).ModifyBy).toBe("ผู้จัดการ ข");
  });

  it("ไม่มีขั้นอนุมัติ → ช่อง workflow ว่าง", () => {
    const row = cells({ approvals: [] });

    for (const column of [
      "LeaveReviewStatus",
      "LeaveReviewComment",
      "LeaveReviewUser",
      "LeaveReviewDate",
      "LeaveApproveStatus",
      "LeaveApproveComment",
      "LeaveApproveUser",
      "LeaveApproveDate",
      "LeaveRecheckStatus",
      "LeaveRecheckComment",
      "LeaveRecheckUser",
      "LeaveRecheckDate",
    ]) {
      expect(row[column], column).toBe("");
    }
  });
});

describe("buildLeaveReportTemplateCells — คอลัมน์ที่ระบบไม่มีข้อมูล", () => {
  it("เว้นว่าง/ศูนย์ตามที่กำหนด (ไม่ทำให้ import พัง)", () => {
    const row = cells();

    for (const column of ["Medical", "COMID", "StatusMail", "PaidRate", "NoScan", "Time1", "Time2", "Time3", "Time4"]) {
      expect(row[column], column).toBe("");
    }
    for (const column of ["QtyOverDay", "QtyOverHrs", "QtyOverMins", "flag"]) {
      expect(row[column], column).toBe("0");
    }
  });
});

describe("date formatters", () => {
  it("คืนค่าว่างเมื่อวันที่ไม่ถูกต้อง/ไม่มี", () => {
    expect(formatReportDate(null)).toBe("");
    expect(formatReportDate("not-a-date")).toBe("");
    expect(formatReportDateTime(null)).toBe("");
  });

  it("ใช้ UTC เพื่อผลลัพธ์คงที่ไม่ขึ้นกับ timezone ของ server", () => {
    expect(formatReportDate("2026-01-09T00:00:00.000Z")).toBe("09/01/2026");
    expect(formatReportDateTime("2026-01-09T23:59:58.000Z")).toBe("09/01/2026 23:59:58");
  });
});
