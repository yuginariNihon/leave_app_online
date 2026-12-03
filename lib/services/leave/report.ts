import { LeaveStatus, Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/core/prisma";
import { timeFromDb } from "@/lib/core/utils";
import type { LeaveReportExportRow } from "@/lib/services/leave/report-template";

export type LeaveReportRecord = {
  leaveId: string;
  staffCode: string;
  staffName: string;
  departmentName: string | null;
  leaveTypeName: string;
  startDate: string | null;
  endDate: string | null;
  totalDays: string | null;
  /** "day" | "hour" */
  leaveMode: string;
  startTime: string | null;
  endTime: string | null;
  hours: string | null;
  status: LeaveStatus;
  createdAt: string;
};

export type LeaveReportFilters = {
  search?: string;
  departmentId?: string;
  leaveTypeId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

export type LeaveReportResult = {
  data: LeaveReportRecord[];
  total: number;
  approved: number;
  rejected: number;
  cancelled: number;
  page: number;
  totalPages: number;
  limit: number;
};

/**
 * เงื่อนไขกรองเดียวที่ใช้ทั้งหน้ารายงานและไฟล์ส่งออก
 * (กันตัวเลขบนหน้าจอกับในไฟล์ไม่ตรงกันเมื่อแก้เงื่อนไขภายหลัง)
 */
export function buildLeaveReportWhere(
  filters: LeaveReportFilters,
): Prisma.DataLeaveWhereInput {
  const { search, departmentId, leaveTypeId, startDate, endDate } = filters;

  const where: Prisma.DataLeaveWhereInput = {
    leave_status: {
      in: [LeaveStatus.approved, LeaveStatus.rejected, LeaveStatus.cancelled],
    },
  };

  const staffWhere: Prisma.StaffInfoWhereInput = {};

  if (departmentId) {
    staffWhere.department_id = departmentId;
  }

  if (search) {
    staffWhere.OR = [
      { staff_code: { contains: search, mode: "insensitive" } },
      { name: { contains: search, mode: "insensitive" } },
    ];
  }

  if (Object.keys(staffWhere).length > 0) {
    where.staff = staffWhere;
  }

  if (leaveTypeId) {
    where.leave_type_id = leaveTypeId;
  }

  if (startDate) {
    where.start_date = {
      gte: new Date(`${startDate}T00:00:00.000Z`),
    };
  }

  if (endDate) {
    where.start_date = {
      ...(where.start_date as object),
      lte: new Date(`${endDate}T23:59:59.999Z`),
    };
  }

  return where;
}

export async function getLeaveReport(
  filters: LeaveReportFilters,
): Promise<LeaveReportResult> {
  const { page = 1, limit = 20 } = filters;
  const where = buildLeaveReportWhere(filters);

  const [data, countGroup] = await Promise.all([
    prisma.dataLeave.findMany({
      where,
      include: {
        staff: {
          select: {
            staff_code: true,
            name: true,
            department: { select: { department_name: true } },
          },
        },
        leaveType: { select: { leave_type_name: true } },
      },
      orderBy: [{ created_at: "desc" }, { leave_id: "asc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.dataLeave.groupBy({
      by: ["leave_status"],
      where,
      _count: true,
    }),
  ]);

  const total = countGroup.reduce((sum, g) => sum + g._count, 0);
  const approved = countGroup.find((g) => g.leave_status === LeaveStatus.approved)?._count ?? 0;
  const rejected = countGroup.find((g) => g.leave_status === LeaveStatus.rejected)?._count ?? 0;
  const cancelled = countGroup.find((g) => g.leave_status === LeaveStatus.cancelled)?._count ?? 0;

  return {
    data: data.map((item) => ({
      leaveId: item.leave_id,
      staffCode: item.staff.staff_code,
      staffName: item.staff.name,
      departmentName: item.staff.department?.department_name ?? null,
      leaveTypeName: item.leaveType.leave_type_name,
      startDate: item.start_date?.toISOString() ?? null,
      endDate: item.end_date?.toISOString() ?? null,
      totalDays: item.total_days?.toString() ?? null,
      leaveMode: item.leave_mode ?? "day",
      startTime: item.start_time ? timeFromDb(item.start_time) : null,
      endTime: item.end_time ? timeFromDb(item.end_time) : null,
      hours: item.hours?.toString() ?? null,
      status: item.leave_status,
      createdAt: item.created_at.toISOString(),
    })),
    total,
    approved,
    rejected,
    cancelled,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}

/**
 * ดึงข้อมูลสำหรับไฟล์ส่งออกรายงานการลารายเดือน (template 57 คอลัมน์)
 *
 * แยกจาก `getLeaveReport` เพราะต้อง select ความสัมพันธ์เพิ่ม (leave case,
 * approvals + ชื่อผู้อนุมัติ, ไฟล์แนบ) ซึ่งไม่ควรถูกส่งไปใน JSON ของหน้ารายการ
 * — เงื่อนไขกรองใช้ `buildLeaveReportWhere` ชุดเดียวกับหน้ารายการ
 *
 * ใช้ `page`/`limit` แบบเดียวกับรายการเพื่อให้ route ส่งออกแบบ stream ได้
 */
export async function getLeaveReportExportRows(
  filters: LeaveReportFilters,
): Promise<LeaveReportExportRow[]> {
  const { page = 1, limit = 500 } = filters;
  const where = buildLeaveReportWhere(filters);

  const data = await prisma.dataLeave.findMany({
    where,
    select: {
      leave_id: true,
      leave_no: true,
      start_date: true,
      end_date: true,
      total_days: true,
      leave_mode: true,
      leave_period: true,
      start_time: true,
      end_time: true,
      hours: true,
      leave_status: true,
      reason: true,
      cancel_reason: true,
      requested_at: true,
      created_at: true,
      updated_at: true,
      staff: {
        select: {
          staff_code: true,
          name: true,
        },
      },
      leaveType: {
        select: {
          leave_type_name: true,
          is_paid: true,
        },
      },
      leaveCase: {
        select: { case_name: true },
      },
      approvals: {
        orderBy: { approval_level: "asc" },
        select: {
          approval_level: true,
          approval_status: true,
          approval_comment: true,
          acted_at: true,
          approver: {
            select: { name: true },
          },
        },
      },
      attachments: {
        where: { archived_at: null },
        select: { file_name: true },
      },
    },
    orderBy: [{ created_at: "desc" }, { leave_id: "asc" }],
    skip: (page - 1) * limit,
    take: limit,
  });

  return data.map((item) => ({
    leaveId: item.leave_id,
    leaveNo: item.leave_no,
    staffCode: item.staff.staff_code,
    staffName: item.staff.name,
    leaveTypeName: item.leaveType.leave_type_name,
    leaveCaseName: item.leaveCase.case_name,
    isPaid: item.leaveType.is_paid,
    startDate: item.start_date?.toISOString() ?? null,
    endDate: item.end_date?.toISOString() ?? null,
    totalDays: item.total_days?.toString() ?? null,
    leaveMode: item.leave_mode,
    leavePeriod: item.leave_period,
    startTime: item.start_time ? timeFromDb(item.start_time) : null,
    endTime: item.end_time ? timeFromDb(item.end_time) : null,
    hours: item.hours?.toString() ?? null,
    status: item.leave_status,
    reason: item.reason,
    cancelReason: item.cancel_reason,
    requestedAt: item.requested_at.toISOString(),
    createdAt: item.created_at.toISOString(),
    updatedAt: item.updated_at.toISOString(),
    approvals: item.approvals.map((approval) => ({
      level: approval.approval_level,
      status: approval.approval_status,
      comment: approval.approval_comment,
      approverName: approval.approver?.name ?? null,
      actedAt: approval.acted_at?.toISOString() ?? null,
    })),
    attachmentNames: item.attachments.map((attachment) => attachment.file_name),
  }));
}
