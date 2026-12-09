import { describe, expect, it } from "vitest";
import {
  LEAVE_REPORT_TEMPLATE_COLUMNS,
  buildLeaveReportTemplateCells,
  formatReportDate,
  formatReportDateTime,
  formatReportTime,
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
  leaveNo: "NFT-L-00001",
  staffCode: "EMP001",
  leaveTypeName: "ลาป่วย",
  isPaid: true,
  paidValue: 100,
  startDate: "2026-12-01T00:00:00.000Z",
  endDate: "2026-12-02T00:00:00.000Z",
  totalDays: "2.00",
  leaveMode: "day",
  leavePeriod: "full_day",
  startTime: null,
  endTime: null,
  shiftStartTime: null,
  shiftEndTime: null,
  hours: null,
  requestedAt: "2026-12-01T03:04:05.000Z",
};

/** วันที่ export แบบคงที่ (2026-12-31 UTC) เพื่อให้เทสต์ไม่ขึ้นกับเวลาจริง */
const EXPORT_DATE = new Date("2026-12-31T00:00:00.000Z");

function cells(
  row: Partial<LeaveReportExportRow> = {},
  exportedAt: Date = EXPORT_DATE,
): Record<string, string> {
  const values = buildLeaveReportTemplateCells({ ...baseRow, ...row }, exportedAt);
  return Object.fromEntries(
    LEAVE_REPORT_TEMPLATE_COLUMNS.map((column, index) => [column, values[index]]),
  );
}

/** ช่องที่ผู้ใช้ระบุว่า "ไม่ต้องใส่ข้อมูล" — ต้องว่างเสมอ */
const BLANK_COLUMNS = [
  "HalfType",
  "Type",
  "Medical",
  "Approved",
  "Approved2",
  "Comment",
  "StatusMail",
  "LeaveRequestComment",
  "LeaveReviewStatus",
  "LeaveReviewComment",
  "LeaveReviewUser",
  "LeaveReviewDate",
  "LeaveApproveStatus",
  "LeaveApproveComment",
  "LeaveApproveUser",
  "LeaveApproveDate",
  "LeaveRecheckComment",
  "CreateBy",
  "ModifyBy",
  "CreateDate",
  "ModifyDate",
  "rowguid",
  "AttachFile",
  "NoScan",
  "Time1",
  "Time2",
  "Time3",
  "Time4",
];

describe("LEAVE_REPORT_TEMPLATE_COLUMNS", () => {
  it("ตรงกับ template 57 คอลัมน์และลำดับไม่สลับ", () => {
    expect(LEAVE_REPORT_TEMPLATE_COLUMNS).toHaveLength(57);
    expect([...LEAVE_REPORT_TEMPLATE_COLUMNS]).toEqual(TEMPLATE);
  });
});

describe("buildLeaveReportTemplateCells — คอลัมน์", () => {
  it("คืน 57 เซลล์เสมอ", () => {
    expect(buildLeaveReportTemplateCells(baseRow, EXPORT_DATE)).toHaveLength(57);
  });
});

describe("buildLeaveReportTemplateCells — ข้อมูลทั่วไป", () => {
  it("map เอกสาร วันที่ รหัสพนักงาน และ period", () => {
    const row = cells();

    expect(row.Document).toBe("NFT-L-00001");
    expect(row.DocumentDate).toBe("01/12/2026");
    expect(row.Employee).toBe("EMP001");
    expect(row.Period).toBe("M2026-12");
    expect(row.FromDateLeave).toBe("01/12/2026");
    expect(row.ToDateLeave).toBe("02/12/2026");
    expect(row.Months).toBe("12");
    expect(row.Years).toBe("2026");
  });

  it("DocumentDate เป็นวัน/เดือน/ปี เท่านั้น (ไม่มีเวลา)", () => {
    expect(cells().DocumentDate).not.toContain(":");
  });

  it("ใช้ leave_id เป็น Document เมื่อไม่มีเลขที่ใบลา", () => {
    expect(
      cells({ leaveNo: null, leaveId: "abcdef12-0000-0000-0000-000000000000" }).Document,
    ).toBe("LV-ABCDEF12");
  });

  it("ใช้ start_date แทน end_date ที่ว่าง", () => {
    expect(cells({ endDate: null }).ToDateLeave).toBe("01/12/2026");
  });

  it("map ประเภทการลาและการจ่ายเงิน", () => {
    expect(cells().Leave).toBe("ลาป่วย");
    expect(cells().Paid).toBe("1");
    expect(cells({ isPaid: false }).Paid).toBe("0");
  });
});

describe("buildLeaveReportTemplateCells — ค่าคงที่ตามที่กำหนด", () => {
  it("UserId / LeaveRequestUser / LeaveRecheckUser = ADMIN", () => {
    const row = cells();

    expect(row.UserId).toBe("ADMIN");
    expect(row.LeaveRequestUser).toBe("ADMIN");
    expect(row.LeaveRecheckUser).toBe("ADMIN");
  });

  it("COMID = NFT, flag = 0", () => {
    const row = cells();

    expect(row.COMID).toBe("NFT");
    expect(row.flag).toBe("0");
  });

  it("PaidRate = LeaveType.paid_value (เปอร์เซ็นการจ่าย)", () => {
    expect(cells().PaidRate).toBe("100");
    expect(cells({ paidValue: 50 }).PaidRate).toBe("50");
    expect(cells({ paidValue: 0 }).PaidRate).toBe("0");
  });

  it("LeaveRequestStatus = submit, LeaveRecheckStatus = Submit", () => {
    const row = cells();

    expect(row.LeaveRequestStatus).toBe("submit");
    expect(row.LeaveRecheckStatus).toBe("Submit");
  });

  it("LeaveRequestDate เท่ากับ DocumentDate", () => {
    const row = cells();

    expect(row.LeaveRequestDate).toBe(row.DocumentDate);
  });

  it("LeaveRecheckDate = วันที่ export ไฟล์ (เวลาไทย)", () => {
    expect(cells().LeaveRecheckDate).toBe("31/12/2026");
    expect(cells({}, new Date("2027-01-05T10:00:00.000Z")).LeaveRecheckDate).toBe("05/01/2027");
    // 18:00 UTC = 01:00 ของวันถัดไปตามเวลาไทย
    expect(cells({}, new Date("2026-12-31T18:00:00.000Z")).LeaveRecheckDate).toBe("01/01/2027");
  });
});

describe("buildLeaveReportTemplateCells — ช่องที่ไม่ต้องใส่ข้อมูล", () => {
  it("ว่างเสมอ", () => {
    const row = cells();

    for (const column of BLANK_COLUMNS) {
      expect(row[column], column).toBe("");
    }
  });

  it("QtyOver* เป็น 0 ตามที่กำหนด", () => {
    const row = cells();

    for (const column of ["QtyOverDay", "QtyOverHrs", "QtyOverMins"]) {
      expect(row[column], column).toBe("0");
    }
  });
});

describe("buildLeaveReportTemplateCells — ครึ่งวัน", () => {
  it("ลาเต็มวัน → Half 0", () => {
    expect(cells({ leavePeriod: "full_day" }).Half).toBe("0");
  });

  it("ลาครึ่งวันเช้า → Half 1 และ QtyDay 0", () => {
    const row = cells({ leavePeriod: "morning", totalDays: "0.50" });

    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
  });

  it("ลาครึ่งวันบ่าย → Half 1 และ QtyDay 0", () => {
    const row = cells({ leavePeriod: "afternoon", totalDays: "0.50" });

    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
  });
});

describe("buildLeaveReportTemplateCells — รายชั่วโมง", () => {
  it("ลา 2.50 ชม. (ไม่ครบ 8) → นับครึ่งวัน (QtyDay 0) แต่เก็บจำนวนชั่วโมง", () => {
    const row = cells({
      leaveMode: "hour",
      hours: "2.50",
      startTime: "09:00",
      endTime: "11:30",
      totalDays: "0.31",
    });

    expect(row.InTime).toBe("09:00");
    expect(row.OutTime).toBe("11:30");
    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
    expect(row.QtyHrs).toBe("2");
    expect(row.QtyMins).toBe("30");
  });

  it("รายชั่วโมงที่มี snapshot เวลากะ → InTime/OutTime เป็นเวลาเข้ากะ/เลิกกะเต็ม", () => {
    const row = cells({
      leaveMode: "hour",
      hours: "2.50",
      startTime: "09:00",
      endTime: "11:30",
      shiftStartTime: "08:00",
      shiftEndTime: "17:00",
    });

    expect(row.InTime).toBe("08:00");
    expect(row.OutTime).toBe("17:00");
    expect(row.QtyHrs).toBe("2");
    expect(row.QtyMins).toBe("30");
  });

  it("ลา 3 ชม. (ไม่ครบ 8) → Half 1 และ QtyDay 0", () => {
    const row = cells({ leaveMode: "hour", hours: "3.00", totalDays: "0.38" });

    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
    expect(row.QtyHrs).toBe("3");
    expect(row.QtyMins).toBe("0");
  });

  it("ลา 7.50 ชม. (ไม่ครบ 8) → Half 1 และ QtyDay 0", () => {
    const row = cells({ leaveMode: "hour", hours: "7.50", totalDays: "0.94" });

    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
    expect(row.QtyHrs).toBe("7");
    expect(row.QtyMins).toBe("30");
  });

  it("ลา 8 ชม. (ครบวันทำงาน) → ไม่นับครึ่งวัน", () => {
    const row = cells({ leaveMode: "hour", hours: "8.00", totalDays: "1.00" });

    expect(row.Half).toBe("0");
    expect(row.QtyDay).toBe("0");
    expect(row.QtyHrs).toBe("8");
    expect(row.QtyMins).toBe("0");
  });

  it("ปัดเศษนาที เช่น 1.33 ชม. → 1 ชม. 20 นาที", () => {
    const row = cells({ leaveMode: "hour", hours: "1.33", startTime: "09:00", endTime: "10:20" });

    expect(row.QtyHrs).toBe("1");
    expect(row.QtyMins).toBe("20");
  });

  it("โหมดรายวัน (เต็มวัน) → QtyHrs/QtyMins = 0 และ InTime/OutTime = 0:00", () => {
    const row = cells({ leaveMode: "day", hours: null, startTime: null, endTime: null });

    expect(row.InTime).toBe("0:00");
    expect(row.OutTime).toBe("0:00");
    expect(row.QtyHrs).toBe("0");
    expect(row.QtyMins).toBe("0");
    expect(row.QtyDay).toBe("2.00");
    expect(row.Half).toBe("0");
  });

  it("โหมดรายวัน (เต็มวัน) ที่มีเวลาในใบลา → ยังส่ง InTime/OutTime = 0:00", () => {
    const row = cells({ leaveMode: "day", hours: null, startTime: "09:05", endTime: "16:45" });

    expect(row.InTime).toBe("0:00");
    expect(row.OutTime).toBe("0:00");
  });

  it("ครึ่งวัน → InTime/OutTime ใช้เวลาเข้ากะ/เลิกกะเต็มจาก snapshot", () => {
    const row = cells({
      leaveMode: "day",
      leavePeriod: "morning",
      hours: "4.00",
      totalDays: "0.50",
      startTime: "08:00",
      endTime: "12:00",
      shiftStartTime: "08:00",
      shiftEndTime: "17:00",
    });

    expect(row.InTime).toBe("08:00");
    expect(row.OutTime).toBe("17:00");
    expect(row.Half).toBe("1");
    expect(row.QtyDay).toBe("0");
  });

  it("ครึ่งวันเก่าที่ไม่มี snapshot เวลากะ → ใช้เวลาของใบลา", () => {
    const row = cells({
      leaveMode: "day",
      leavePeriod: "afternoon",
      hours: "4.00",
      totalDays: "0.50",
      startTime: "13:00",
      endTime: "17:00",
      shiftStartTime: null,
      shiftEndTime: null,
    });

    expect(row.InTime).toBe("13:00");
    expect(row.OutTime).toBe("17:00");
  });

  it("ครึ่งวันเก่าที่ไม่มีเวลาเลย → ใช้เวลามาตรฐาน 08:00/17:00", () => {
    const row = cells({
      leaveMode: "day",
      leavePeriod: "afternoon",
      hours: null,
      totalDays: "0.50",
      startTime: null,
      endTime: null,
    });

    expect(row.InTime).toBe("08:00");
    expect(row.OutTime).toBe("17:00");
  });

  it("ตัดวินาทีออก — เวลาในไฟล์เป็น hh:mm เท่านั้น", () => {
    const row = cells({
      leaveMode: "hour",
      hours: "1.00",
      startTime: "8:00:00",
      endTime: "17:30:45",
    });

    expect(row.InTime).toBe("08:00");
    expect(row.OutTime).toBe("17:30");
  });
});

describe("formatReportTime", () => {
  it("คืน hh:mm ที่ pad ชั่วโมง/นาที 2 หลัก", () => {
    expect(formatReportTime("8:00")).toBe("08:00");
    expect(formatReportTime("08:00")).toBe("08:00");
    expect(formatReportTime("17:5")).toBe("17:05");
    expect(formatReportTime("08:00:00")).toBe("08:00");
    expect(formatReportTime("09:30:59")).toBe("09:30");
  });

  it("รองรับ Date ของ @db.Time และคืนค่าว่างเมื่อค่าไม่ถูกต้อง", () => {
    expect(formatReportTime(new Date(Date.UTC(1970, 0, 1, 8, 0, 0)))).toBe("08:00");
    expect(formatReportTime(null)).toBe("");
    expect(formatReportTime("")).toBe("");
    expect(formatReportTime("not-a-time")).toBe("");
    expect(formatReportTime("25:00")).toBe("");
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
