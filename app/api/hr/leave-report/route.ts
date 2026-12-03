import { NextRequest, NextResponse } from "next/server";
import { requireHR } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
import { getLeaveReport, getLeaveReportExportRows } from "@/lib/services/leaveService";
import {
  LEAVE_REPORT_EXPORT_FILENAME,
  LEAVE_REPORT_EXPORT_SHEET_NAME,
  LEAVE_REPORT_TEMPLATE_COLUMNS,
  buildLeaveReportTemplateCells,
} from "@/lib/services/leave/report-template";
import { csvStreamResponse, parsePagination } from "@/lib/core/http";
import { xlsxResponse } from "@/lib/core/excel";

export const runtime = "nodejs";

const PAGE_SIZE = 500;

export async function GET(request: NextRequest) {
  try {
    const auth = await requireHR();
    if (auth.error) return auth.error;

    const { searchParams } = request.nextUrl;
    const stream = searchParams.get("stream") === "true";
    const excel = searchParams.get("format") === "xlsx";

    const baseFilters = {
      search: searchParams.get("search") || undefined,
      departmentId: searchParams.get("departmentId") || undefined,
      leaveTypeId: searchParams.get("leaveTypeId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    };

    if (!stream && !excel) {
      const { page, limit } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 500 });
      const result = await getLeaveReport({ ...baseFilters, page, limit });
      return NextResponse.json(result);
    }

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
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
