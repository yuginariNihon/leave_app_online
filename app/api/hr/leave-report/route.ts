import { NextRequest, NextResponse } from "next/server";
import { requireHR } from "@/lib/auth/api-guards";
import { apiErrorResponse } from "@/lib/core/errors";
import { getLeaveReport, getLeaveReportExportRows } from "@/lib/services/leaveService";
import { buildLeaveReportTemplateCells, LEAVE_REPORT_TEMPLATE_COLUMNS } from "@/lib/services/leave/report-template";
import { csvStreamResponse, parsePagination } from "@/lib/core/http";

export const runtime = "nodejs";

const PAGE_SIZE = 500;

export async function GET(request: NextRequest) {
  try {
    const auth = await requireHR();
    if (auth.error) return auth.error;

    const { searchParams } = request.nextUrl;
    const stream = searchParams.get("stream") === "true";

    const baseFilters = {
      search: searchParams.get("search") || undefined,
      departmentId: searchParams.get("departmentId") || undefined,
      leaveTypeId: searchParams.get("leaveTypeId") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    };

    if (!stream) {
      const { page, limit } = parsePagination(searchParams, { defaultLimit: 20, maxLimit: 500 });
      const result = await getLeaveReport({ ...baseFilters, page, limit });
      return NextResponse.json(result);
    }

    return csvStreamResponse({
      filename: "leave_report_monthly",
      columns: [...LEAVE_REPORT_TEMPLATE_COLUMNS],
      rows: async function* () {
        let page = 1;
        while (true) {
          const rows = await getLeaveReportExportRows({ ...baseFilters, page, limit: PAGE_SIZE });
          if (!rows.length) break;
          for (const row of rows) {
            yield buildLeaveReportTemplateCells(row);
          }
          if (rows.length < PAGE_SIZE) break;
          page++;
        }
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
