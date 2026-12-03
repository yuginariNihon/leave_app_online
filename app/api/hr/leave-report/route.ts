import { NextRequest, NextResponse } from "next/server";
import { requireHR } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
<<<<<<< HEAD
import { getLeaveReport, getLeaveReportExportRows } from "@/lib/services/leaveService";
import {
  LEAVE_REPORT_EXPORT_FILENAME,
  LEAVE_REPORT_EXPORT_SHEET_NAME,
  LEAVE_REPORT_TEMPLATE_COLUMNS,
  buildLeaveReportTemplateCells,
} from "@/lib/services/leave/report-template";
import { csvStreamResponse, parsePagination } from "@/lib/core/http";
import { xlsxResponse } from "@/lib/core/excel";
=======
import { getLeaveReport } from "@/lib/services/leaveService";
import { formatLeaveDateRange, formatDays } from "@/lib/core/utils";
import { csvStreamResponse, parsePagination } from "@/lib/core/http";
import { statusTextMap } from "@/components/leave-history/types";
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94

export const runtime = "nodejs";

const PAGE_SIZE = 500;

<<<<<<< HEAD
=======
type LeaveReportCsvRow = {
  staffCode: string;
  staffName: string;
  departmentName?: string | null;
  leaveTypeName: string;
  startDate: string | null;
  endDate: string | null;
  totalDays: string | null;
  status: string;
  leaveMode?: string;
  startTime?: string | null;
  endTime?: string | null;
  hours?: string | null;
};

function buildLeaveReportCsvCells(r: LeaveReportCsvRow): string[] {
  const isHour = r.leaveMode === "hour";
  const daysLabel = isHour
    ? r.totalDays
      ? `${Number(r.totalDays)} วัน (คิดจากชั่วโมง ÷ 8)`
      : ""
    : r.totalDays
      ? formatDays(r.totalDays)
      : "";
  return [
    r.staffCode,
    r.staffName,
    r.departmentName ?? "",
    r.leaveTypeName,
    formatLeaveDateRange(r.startDate, r.endDate),
    r.startTime ?? "",
    r.endTime ?? "",
    r.hours ?? "",
    daysLabel,
    statusTextMap[r.status as keyof typeof statusTextMap] ?? r.status,
  ];
}

>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94
export async function GET(request: NextRequest) {
  try {
    const auth = await requireHR();
    if (auth.error) return auth.error;

    const { searchParams } = request.nextUrl;
    const stream = searchParams.get("stream") === "true";
<<<<<<< HEAD
    const excel = searchParams.get("format") === "xlsx";
=======
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94

    const baseFilters = {
      search: searchParams.get("search") || undefined,
      departmentId: searchParams.get("departmentId") || undefined,
      leaveTypeId: searchParams.get("leaveTypeId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    };

<<<<<<< HEAD
    if (!stream && !excel) {
=======
    if (!stream) {
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94
      const { page, limit } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 500 });
      const result = await getLeaveReport({ ...baseFilters, page, limit });
      return NextResponse.json(result);
    }

<<<<<<< HEAD
    const columns = [...LEAVE_REPORT_TEMPLATE_COLUMNS];
    const rows = async function* () {
      // ตรึงวันที่ export ครั้งเดียว ให้ทุกแถวในไฟล์ใช้วันเดียวกัน
      const exportedAt = new Date();
      let page = 1;
      while (true) {
        const pageRows = await getLeaveReportExportRows({ ...baseFilters, page, limit: PAGE_SIZE });
        if (!pageRows.length) break;
        for (const row of pageRows) {
          yield buildLeaveReportTemplateCells(row, exportedAt);
        }
        if (pageRows.length < PAGE_SIZE) break;
        page++;
      }
    };

    if (excel) {
      return xlsxResponse({
        filename: LEAVE_REPORT_EXPORT_FILENAME,
        sheetName: LEAVE_REPORT_EXPORT_SHEET_NAME,
        columns,
        rows,
      });
    }

    return csvStreamResponse({
      filename: "leave_report_monthly",
      columns,
      rows,
=======
    return csvStreamResponse({
      filename: "leave_report",
      columns: [
        "รหัสพนักงาน",
        "ชื่อ-นามสกุล",
        "แผนก",
        "ประเภทการลา",
        "วันที่ลา",
        "เวลาเริ่ม",
        "เวลาสิ้นสุด",
        "จำนวนชั่วโมง",
        "จำนวนวัน",
        "สถานะ",
      ],
      rows: async function* () {
        let page = 1;
        while (true) {
          const result = await getLeaveReport({ ...baseFilters, page, limit: PAGE_SIZE });
          const rows = result.data as unknown as LeaveReportCsvRow[];
          if (!rows.length) break;
          for (const row of rows) {
            yield buildLeaveReportCsvCells(row);
          }
          if (rows.length < PAGE_SIZE) break;
          page++;
        }
      },
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
