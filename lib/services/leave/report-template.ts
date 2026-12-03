/**
 * รายงานการลารายเดือน — รูปแบบไฟล์ส่งออก 57 คอลัมน์ตาม template ของระบบเดิม
 *
 * แยกเป็น pure module (ไม่ import Prisma) เพื่อให้เทสต์ได้โดยไม่ต้องมี DB
 * และให้ route แค่เรียกใช้ ไม่ต้องถือ mapping ไว้เอง
 *
 * ── Mapping (แหล่งข้อมูลจริงในระบบนี้) ────────────────────────────────────────
 * | คอลัมน์                          | ที่มา                                                        |
 * |-----------------------------------|--------------------------------------------------------------|
 * | Document                          | `DataLeave.leave_no` (fallback `LV-XXXXXXXX` จาก leave_id)   |
 * | DocumentDate                      | `requested_at`                                                |
 * | Employee                          | `StaffInfo.name`                                              |
 * | Period                            | เดือน/ปีของวันลา `MM/YYYY`                                    |
 * | FromDateLeave / ToDateLeave       | `start_date` / `end_date` (fallback = start_date)             |
 * | Half / HalfType                   | `leave_period` → 1/0 · morning=M, afternoon=A, full_day=ว่าง    |
 * | Type                              | `LeaveCase.case_name`                                         |
 * | InTime / OutTime                  | `start_time` / `end_time` (เฉพาะโหมดรายชั่วโมง)               |
 * | QtyDay                            | `total_days` (โหมดรายวัน) · 0 เมื่อเป็นรายชั่วโมง              |
 * | QtyHrs / QtyMins                  | แยกจาก `hours` (เช่น 2.50 → 2 ชม. 30 นาที)                    |
 * | QtyOverDay/Hrs/Mins               | ไม่มีแนวคิด OT ในระบบ → 0                                     |
 * | Leave                             | `LeaveType.leave_type_name`                                   |
 * | Paid                              | `LeaveType.is_paid` → 1/0                                     |
 * | Medical                           | ไม่มีข้อมูล → ว่าง                                            |
 * | Approved                          | `leave_status = approved` → 1/0                               |
 * | Approved2                         | มีขั้นอนุมัติ level ≥ 2 ที่ approved → 1/0                     |
 * | Comment                           | `reason` (ถ้ายกเลิกใช้ `cancel_reason`)                       |
 * | UserId                            | `StaffInfo.staff_code`                                        |
 * | COMID / StatusMail / PaidRate / NoScan / Time1–4 | ไม่มีข้อมูล → ว่าง                             |
 * | Months / Years                    | เดือน / ปี (ค.ศ.) ของวันลา                                    |
 * | flag                              | 0 (คงที่)                                                     |
 * | LeaveRequestStatus/Comment/User/Date | สถานะคำขอ · เหตุผล · ชื่อผู้ลา · `requested_at`            |
 * | LeaveReview*                      | ขั้นอนุมัติ level 1                                           |
 * | LeaveApprove*                     | ขั้นอนุมัติ level 2                                           |
 * | LeaveRecheck*                     | ขั้นอนุมัติ level 3 (ระดับ 4 ขึ้นไปไม่แสดง)                    |
 * | CreateBy / ModifyBy               | ผู้ลา / ผู้อนุมัติคนสุดท้าย (fallback ผู้ลา)                   |
 * | CreateDate / ModifyDate           | `created_at` / `updated_at`                                   |
 * | rowguid                           | `DataLeave.leave_id`                                          |
 * | AttachFile                        | ชื่อไฟล์แนบที่ยังไม่ archived คั่นด้วย "; "                   |
 *
 * หมายเหตุ: ค่าธง (Half/Paid/Approved/flag) ใช้ 1/0 เพื่อให้ Excel/ระบบเดิมอ่านต่อได้
 * และวันที่ใช้ `DD/MM/YYYY` / `DD/MM/YYYY HH:mm:ss` ตามที่โปรเจกต์นี้แสดงผลอยู่แล้ว
 */

/** ลำดับคอลัมน์ต้องตรงกับ template ของระบบเดิม (57 คอลัมน์) — ห้ามสลับ */
export const LEAVE_REPORT_TEMPLATE_COLUMNS: readonly string[] = [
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

export type LeaveReportExportApproval = {
  level: number;
  status: string;
  comment: string | null;
  approverName: string | null;
  actedAt: string | null;
};

/** แถวข้อมูลดิบสำหรับ export — ประกอบจาก DataLeave + relations ใน `report.ts` */
export type LeaveReportExportRow = {
  leaveId: string;
  leaveNo: string | null;
  staffCode: string;
  staffName: string;
  leaveTypeName: string;
  leaveCaseName: string;
  isPaid: boolean;
  startDate: string | null;
  endDate: string | null;
  totalDays: string | null;
  /** "day" | "hour" */
  leaveMode: string;
  /** "full_day" | "morning" | "afternoon" */
  leavePeriod: string;
  startTime: string | null;
  endTime: string | null;
  hours: string | null;
  status: string;
  reason: string | null;
  cancelReason: string | null;
  requestedAt: string;
  createdAt: string;
  updatedAt: string;
  approvals: LeaveReportExportApproval[];
  attachmentNames: string[];
};

type DateParts = {
  day: string;
  month: string;
  year: string;
  hour: string;
  minute: string;
  second: string;
};

function dateParts(iso: string | null): DateParts | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return {
    day: String(date.getUTCDate()).padStart(2, "0"),
    month: String(date.getUTCMonth() + 1).padStart(2, "0"),
    year: String(date.getUTCFullYear()),
    hour: String(date.getUTCHours()).padStart(2, "0"),
    minute: String(date.getUTCMinutes()).padStart(2, "0"),
    second: String(date.getUTCSeconds()).padStart(2, "0"),
  };
}

/** `DD/MM/YYYY` (ค่าวันที่ล้วน) */
export function formatReportDate(iso: string | null): string {
  const parts = dateParts(iso);
  return parts ? `${parts.day}/${parts.month}/${parts.year}` : "";
}

/** `DD/MM/YYYY HH:mm:ss` (ค่า timestamp) */
export function formatReportDateTime(iso: string | null): string {
  const parts = dateParts(iso);
  if (!parts) return "";
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** เดือน/ปี (ค.ศ.) ของวันที่ — ใช้กับ Period / Months / Years */
function monthYear(iso: string | null): { month: string; year: string } {
  const parts = dateParts(iso);
  return parts ? { month: parts.month, year: parts.year } : { month: "", year: "" };
}

/**
 * แยกจำนวนชั่วโมงทศนิยมเป็นชั่วโมง + นาที
 * 2.50 ชม. → 2 ชม. 30 นาที · 1.33 ชม. → 1 ชม. 20 นาที (ปัดเป็นนาที)
 */
function splitHours(hours: string | null): { hrs: string; mins: string } {
  const total = Number(hours ?? 0);
  if (!Number.isFinite(total) || total <= 0) return { hrs: "0", mins: "0" };
  const totalMinutes = Math.round(total * 60);
  return {
    hrs: String(Math.floor(totalMinutes / 60)),
    mins: String(totalMinutes % 60),
  };
}

function approvalFlag(approvals: LeaveReportExportApproval[], level: number): string {
  return approvals.some((a) => a.level === level && a.status === "approved") ? "1" : "0";
}

function stageCells(
  approval: LeaveReportExportApproval | undefined,
): [string, string, string, string] {
  if (!approval) return ["", "", "", ""];
  return [
    approval.status,
    approval.comment ?? "",
    approval.approverName ?? "",
    formatReportDateTime(approval.actedAt),
  ];
}

function lastActorName(row: LeaveReportExportRow): string {
  let latest: LeaveReportExportApproval | null = null;
  for (const approval of row.approvals) {
    if (!approval.actedAt || !approval.approverName) continue;
    if (!latest || approval.actedAt > (latest.actedAt ?? "")) {
      latest = approval;
    }
  }
  return latest?.approverName ?? row.staffName;
}

/**
 * แปลง 1 แถวเป็น 57 เซลล์ตามลำดับ `LEAVE_REPORT_TEMPLATE_COLUMNS`
 *
 * ใช้ `Map` ของ level → approval เพื่อ map 4 ขั้น workflow แบบตรงไปตรงมา
 * (ระบบนี้มีเพียง approval level 1..N ไม่ได้แยกประเภทขั้น จึงใช้ level เรียงลำดับ)
 */
export function buildLeaveReportTemplateCells(row: LeaveReportExportRow): string[] {
  const isHour = row.leaveMode === "hour";
  const period = monthYear(row.startDate ?? row.requestedAt);
  const quantity = splitHours(row.hours);

  const approvalsByLevel = new Map<number, LeaveReportExportApproval>();
  for (const approval of row.approvals) {
    // เก็บตัวแรกของแต่ละ level (unique อยู่แล้วใน DB แต่กันข้อมูลซ้ำ)
    if (!approvalsByLevel.has(approval.level)) approvalsByLevel.set(approval.level, approval);
  }

  const review = approvalsByLevel.get(1);
  const approve = approvalsByLevel.get(2);
  const recheck = approvalsByLevel.get(3);

  const half = row.leavePeriod === "morning" || row.leavePeriod === "afternoon";
  const halfType =
    row.leavePeriod === "morning" ? "M" : row.leavePeriod === "afternoon" ? "A" : "";

  const documentNo =
    row.leaveNo || `LV-${row.leaveId.slice(0, 8).toUpperCase()}`;

  return [
    documentNo, // Document
    formatReportDateTime(row.requestedAt), // DocumentDate
    row.staffName, // Employee
    period.month && period.year ? `${period.month}/${period.year}` : "", // Period
    formatReportDate(row.startDate), // FromDateLeave
    formatReportDate(row.endDate ?? row.startDate), // ToDateLeave
    half ? "1" : "0", // Half
    halfType, // HalfType
    row.leaveCaseName, // Type
    isHour ? row.startTime ?? "" : "", // InTime
    isHour ? row.endTime ?? "" : "", // OutTime
    isHour ? "0" : row.totalDays ?? "0", // QtyDay
    isHour ? quantity.hrs : "0", // QtyHrs
    isHour ? quantity.mins : "0", // QtyMins
    "0", // QtyOverDay
    "0", // QtyOverHrs
    "0", // QtyOverMins
    row.leaveTypeName, // Leave
    row.isPaid ? "1" : "0", // Paid
    "", // Medical
    row.status === "approved" ? "1" : "0", // Approved
    approvalFlag(row.approvals, 2), // Approved2
    row.reason ?? row.cancelReason ?? "", // Comment
    row.staffCode, // UserId
    "", // COMID
    period.month, // Months
    period.year, // Years
    "", // StatusMail
    "0", // flag
    row.status, // LeaveRequestStatus
    row.reason ?? "", // LeaveRequestComment
    row.staffName, // LeaveRequestUser
    formatReportDateTime(row.requestedAt), // LeaveRequestDate
    ...stageCells(review), // LeaveReviewStatus/Comment/User/Date
    ...stageCells(approve), // LeaveApproveStatus/Comment/User/Date
    ...stageCells(recheck), // LeaveRecheckStatus/Comment/User/Date
    row.staffName, // CreateBy
    lastActorName(row), // ModifyBy
    formatReportDateTime(row.createdAt), // CreateDate
    formatReportDateTime(row.updatedAt), // ModifyDate
    row.leaveId, // rowguid
    row.attachmentNames.join("; "), // AttachFile
    "", // PaidRate
    "", // NoScan
    "", // Time1
    "", // Time2
    "", // Time3
    "", // Time4
  ];
}
