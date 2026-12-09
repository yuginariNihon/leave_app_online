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
 * | DocumentDate                      | `requested_at` → `DD/MM/YYYY`                                 |
 * | Employee                          | `StaffInfo.staff_code`                                        |
 * | Period                            | `M{ปี ค.ศ.}-{เดือน}` เช่น `M2026-12`                          |
 * | FromDateLeave / ToDateLeave       | `start_date` / `end_date` (fallback = start_date)             |
 * | Half / HalfType                   | Half = `leave_period` หรือลา < 8 ชม. → 1/0 · HalfType = ว่าง   |
 * | Type                              | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 * | InTime / OutTime                  | ลาเต็มวัน = `0:00` · ครึ่งวัน/รายชั่วโมง = `shift_start_time` / `shift_end_time` (fallback `start_time` / `end_time`, แล้ว 08:00 / 17:00) |
 * | QtyDay                            | 0 เมื่อลาครึ่งวัน/รายชั่วโมง · `total_days` เมื่อลาเต็มวัน   |
 * | QtyHrs / QtyMins                  | แยกจาก `hours` (เช่น 2.50 → 2 ชม. 30 นาที)                    |
 * | QtyOverDay/Hrs/Mins               | ไม่มีแนวคิด OT ในระบบ → 0                                     |
 * | Leave                             | `LeaveType.leave_type_name`                                   |
 * | Paid                              | `LeaveType.is_paid` → 1/0                                     |
 * | Medical / Approved / Approved2 / Comment | ไม่ต้องใส่ข้อมูล → ว่าง                               |
 * | UserId                            | ค่าคงที่ `ADMIN`                                              |
 * | COMID                             | ค่าคงที่ `NFT`                                                |
 * | Months / Years                    | เดือน / ปี (ค.ศ.) ของวันลา                                    |
 * | StatusMail                        | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 * | flag                              | 0 (คงที่)                                                     |
 * | LeaveRequestStatus                | ค่าคงที่ `submit`                                             |
 * | LeaveRequestComment               | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 * | LeaveRequestUser                  | ค่าคงที่ `ADMIN`                                              |
 * | LeaveRequestDate                  | ค่าเดียวกับ DocumentDate                                      |
 * | LeaveReview* / LeaveApprove*      | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 * | LeaveRecheckStatus                | ค่าคงที่ `Submit`                                             |
 * | LeaveRecheckComment               | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 * | LeaveRecheckUser                  | ค่าคงที่ `ADMIN`                                              |
 * | LeaveRecheckDate                  | วันที่ export ไฟล์ (`DD/MM/YYYY`)                              |
 * | CreateBy / ModifyBy / CreateDate / ModifyDate / rowguid / AttachFile | ไม่ต้องใส่ข้อมูล → ว่าง |
 * | PaidRate                          | `LeaveType.paid_value` (เปอร์เซ็นการจ่าย)                      |
 * | NoScan / Time1–4                  | ไม่ต้องใส่ข้อมูล → ว่าง                                  |
 *
 * หมายเหตุ: ค่าธง (Half/Paid/flag) ใช้ 1/0 เพื่อให้ Excel/ระบบเดิมอ่านต่อได้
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

/** ชื่อไฟล์/ชื่อชีทของรายงานส่งออก (ใช้กับปุ่ม Export Excel) */
export const LEAVE_REPORT_EXPORT_FILENAME = "LEAVEDESCRIPTION";
export const LEAVE_REPORT_EXPORT_SHEET_NAME = "LEAVEDESCRIPTION";

/** แถวข้อมูลดิบสำหรับ export — ประกอบจาก DataLeave + relations ใน `report.ts` */
export type LeaveReportExportRow = {
  leaveId: string;
  leaveNo: string | null;
  staffCode: string;
  leaveTypeName: string;
  isPaid: boolean;
  /** เปอร์เซ็นการจ่ายของประเภทลา (`LeaveType.paid_value`) */
  paidValue: number;
  startDate: string | null;
  endDate: string | null;
  totalDays: string | null;
  /** "day" | "hour" */
  leaveMode: string;
  /** "full_day" | "morning" | "afternoon" */
  leavePeriod: string;
  startTime: string | null;
  endTime: string | null;
  /** เวลาเข้ากะ/เลิกกะที่เลือกตอนยื่นใบลา (snapshot) — ใช้กับ export ครึ่งวัน/รายชั่วโมง */
  shiftStartTime: string | null;
  shiftEndTime: string | null;
  hours: string | null;
  requestedAt: string;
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

/**
 * วันที่ปัจจุบันตามเวลาไทย (UTC+7) — ใช้กับ "วันที่ export ไฟล์"
 * เพื่อไม่ให้ไฟล์ที่ export ช่วงเช้ามืดของไทยลงวันที่เป็นวันก่อนหน้า
 */
function formatBangkokDate(date: Date): string {
  return formatReportDate(new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString());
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

/**
 * แปลงเวลาเป็น `hh:mm` เท่านั้น (ตัดวินาทีทิ้ง)
 *
 * รับได้ทั้ง `8:00`, `08:00`, `08:00:00` และค่า ISO timestamp ของ `@db.Time`
 * คืนค่าว่างเมื่อแปลงไม่ได้ เพื่อให้ผู้เรียกไปใช้ค่า default ต่อได้
 */
export function formatReportTime(value: string | Date | null | undefined): string {
  if (!value) return "";

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return "";
    return `${String(value.getUTCHours()).padStart(2, "0")}:${String(
      value.getUTCMinutes(),
    ).padStart(2, "0")}`;
  }

  const match = /(\d{1,2}):(\d{1,2})/.exec(value);
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return "";
  if (hour > 23 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** ค่าคงที่ของ template ที่ผู้ใช้กำหนด (ไม่ผูกกับข้อมูลใน DB) */
const EXPORT_USER = "ADMIN";
const EXPORT_COM_ID = "NFT";
const EXPORT_STATUS = "submit";
const EXPORT_RECHECK_STATUS = "Submit";
/** เวลาทำงานมาตรฐาน — ใช้เมื่อใบลาไม่มีเวลาเข้า/ออก (ส่วนใหญ่คือลาเต็มวัน) */
const DEFAULT_IN_TIME = "08:00";
const DEFAULT_OUT_TIME = "17:00";
/** ชั่วโมงทำงานมาตรฐานต่อวัน — ลาที่ไม่ครบจำนวนนี้นับเป็นครึ่งวัน */
const WORK_HOURS_PER_DAY = 8;

/** จำนวนชั่วโมงของใบลา (0 = ไม่มีข้อมูล/ไม่ใช่ลาเป็นชั่วโมง) */
function leaveHours(hours: string | null): number {
  const value = Number(hours ?? 0);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * แปลง 1 แถวเป็น 57 เซลล์ตามลำดับ `LEAVE_REPORT_TEMPLATE_COLUMNS`
 *
 * ช่องที่ผู้ใช้ระบุว่า "ไม่ต้องใส่ข้อมูล" จะคืนค่าว่างเสมอ แม้ข้อมูลจะมีใน DB
 * ค่าคงที่: UserId/LeaveRequestUser/LeaveRecheckUser = ADMIN · COMID = NFT
 * · LeaveRequestStatus = submit · LeaveRecheckStatus = Submit
 *
 * เวลา (`InTime`/`OutTime`) — ลาเต็มวันส่งออกเป็น `0:00`; ลาครึ่งวัน/รายชั่วโมง
 * ส่งออกเป็น `hh:mm` จากเวลาเข้า-ออกของใบลา (มาจากกะที่เลือก) ถ้าใบลาไม่มีเวลา
 * จะใช้ 08:00 / 17:00 ตามเวลาทำงานมาตรฐาน (รูปแบบนี้ใช้เฉพาะไฟล์ export)
 *
 * ลาเป็นชั่วโมงที่ไม่ครบ 8 ชั่วโมงทำงาน → นับเป็น **ครึ่งวัน** (`Half = 1`,
 * `QtyDay = 0`) แต่ยังส่งจำนวนชั่วโมงจริงทาง `QtyHrs`/`QtyMins` ด้วย
 *
 * `exportedAt` ใช้กับ `LeaveRecheckDate` (วันที่ export ไฟล์) — ส่งเข้ามาได้
 * เพื่อให้เทสต์ผลลัพธ์คงที่
 */
export function buildLeaveReportTemplateCells(
  row: LeaveReportExportRow,
  exportedAt: Date = new Date(),
): string[] {
  const isHour = row.leaveMode === "hour";
  const period = monthYear(row.startDate ?? row.requestedAt);
  const quantity = splitHours(row.hours);

  // ลาไม่ครบ 8 ชั่วโมงทำงาน → นับเป็นครึ่งวัน แต่ยังเก็บจำนวนชั่วโมงจริงไว้
  const hours = leaveHours(row.hours);
  const isShortHours = hours > 0 && hours < WORK_HOURS_PER_DAY;
  const showHours = isHour || isShortHours;

  const half =
    row.leavePeriod === "morning" ||
    row.leavePeriod === "afternoon" ||
    isShortHours;

  const documentNo =
    row.leaveNo || `LV-${row.leaveId.slice(0, 8).toUpperCase()}`;
  const documentDate = formatReportDate(row.requestedAt);

  // ลาเต็มวัน → InTime/OutTime = 0:00
  // ครึ่งวัน/รายชั่วโมง → ใช้เวลาเข้ากะ/เลิกกะที่เลือกไว้ (snapshot);
  // ถ้าไม่มี (ใบลาเก่า) ใช้เวลาเข้า-ออกของใบลา แล้วจึง fallback เวลาทำงานมาตรฐาน
  const isFullDay = !isHour && !half;
  const shiftIn = formatReportTime(row.shiftStartTime);
  const shiftOut = formatReportTime(row.shiftEndTime);
  const inTime = isFullDay
    ? "0:00"
    : shiftIn || formatReportTime(row.startTime) || DEFAULT_IN_TIME;
  const outTime = isFullDay
    ? "0:00"
    : shiftOut || formatReportTime(row.endTime) || DEFAULT_OUT_TIME;

  // ลาครึ่งวัน (รวมถึงลา < 8 ชม.) → QtyDay = 0 (จำนวนชั่วโมงยังอยู่ที่ QtyHrs/QtyMins)
  const qtyDay = half ? "0" : isHour ? "0" : row.totalDays ?? "0";

  return [
    documentNo, // Document
    documentDate, // DocumentDate (DD/MM/YYYY)
    row.staffCode, // Employee
    period.month && period.year ? `M${period.year}-${period.month}` : "", // Period
    formatReportDate(row.startDate), // FromDateLeave
    formatReportDate(row.endDate ?? row.startDate), // ToDateLeave
    half ? "1" : "0", // Half
    "", // HalfType — ไม่ต้องใส่ข้อมูล
    "", // Type — ไม่ต้องใส่ข้อมูล
    inTime, // InTime (hh:mm · default 08:00)
    outTime, // OutTime (hh:mm · default 17:00)
    qtyDay, // QtyDay (0.5 เมื่อลา < 8 ชม.)
    showHours ? quantity.hrs : "0", // QtyHrs
    showHours ? quantity.mins : "0", // QtyMins
    "0", // QtyOverDay
    "0", // QtyOverHrs
    "0", // QtyOverMins
    row.leaveTypeName, // Leave
    row.isPaid ? "1" : "0", // Paid
    "", // Medical
    "", // Approved — ไม่ต้องใส่ข้อมูล
    "", // Approved2 — ไม่ต้องใส่ข้อมูล
    "", // Comment — ไม่ต้องใส่ข้อมูล
    EXPORT_USER, // UserId
    EXPORT_COM_ID, // COMID
    period.month, // Months
    period.year, // Years
    "", // StatusMail — ไม่ต้องใส่ข้อมูล
    "0", // flag
    EXPORT_STATUS, // LeaveRequestStatus
    "", // LeaveRequestComment — ไม่ต้องใส่ข้อมูล
    EXPORT_USER, // LeaveRequestUser
    documentDate, // LeaveRequestDate (เท่ากับ DocumentDate)
    "", // LeaveReviewStatus — ไม่ต้องใส่ข้อมูล
    "", // LeaveReviewComment — ไม่ต้องใส่ข้อมูล
    "", // LeaveReviewUser — ไม่ต้องใส่ข้อมูล
    "", // LeaveReviewDate — ไม่ต้องใส่ข้อมูล
    "", // LeaveApproveStatus — ไม่ต้องใส่ข้อมูล
    "", // LeaveApproveComment — ไม่ต้องใส่ข้อมูล
    "", // LeaveApproveUser — ไม่ต้องใส่ข้อมูล
    "", // LeaveApproveDate — ไม่ต้องใส่ข้อมูล
    EXPORT_RECHECK_STATUS, // LeaveRecheckStatus
    "", // LeaveRecheckComment — ไม่ต้องใส่ข้อมูล
    EXPORT_USER, // LeaveRecheckUser
    formatBangkokDate(exportedAt), // LeaveRecheckDate (วันที่ export ตามเวลาไทย)
    "", // CreateBy — ไม่ต้องใส่ข้อมูล
    "", // ModifyBy — ไม่ต้องใส่ข้อมูล
    "", // CreateDate — ไม่ต้องใส่ข้อมูล
    "", // ModifyDate — ไม่ต้องใส่ข้อมูล
    "", // rowguid — ไม่ต้องใส่ข้อมูล
    "", // AttachFile — ไม่ต้องใส่ข้อมูล
    String(row.paidValue), // PaidRate (เปอร์เซ็นการจ่ายของประเภทลา)
    "", // NoScan — ไม่ต้องใส่ข้อมูล
    "", // Time1 — ไม่ต้องใส่ข้อมูล
    "", // Time2 — ไม่ต้องใส่ข้อมูล
    "", // Time3 — ไม่ต้องใส่ข้อมูล
    "", // Time4 — ไม่ต้องใส่ข้อมูล
  ];
}
