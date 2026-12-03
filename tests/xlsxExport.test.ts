import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { buildXlsxBuffer } from "@/lib/core/excel";
import {
  LEAVE_REPORT_EXPORT_FILENAME,
  LEAVE_REPORT_EXPORT_SHEET_NAME,
} from "@/lib/services/leave/report-template";

describe("buildXlsxBuffer", () => {
  it("ตั้งชื่อชีทตามที่กำหนดและเขียนหัวตาราง/ข้อมูลครบ", async () => {
    const buffer = await buildXlsxBuffer({
      sheetName: "LEAVEDESCRIPTION",
      columns: ["Document", "Employee"],
      rows: async function* () {
        yield ["NFT-L-00001", "EMP001"];
        yield ["NFT-L-00002", "EMP002"];
      },
    });

    const workbook = new ExcelJS.Workbook();
    type XlsxLoadInput = Parameters<typeof workbook.xlsx.load>[0];
    await workbook.xlsx.load(Buffer.from(buffer) as unknown as XlsxLoadInput);
    const sheet = workbook.worksheets[0];

    expect(workbook.worksheets).toHaveLength(1);
    expect(sheet.name).toBe("LEAVEDESCRIPTION");
    expect(sheet.getRow(1).values).toEqual([undefined, "Document", "Employee"]);
    expect(sheet.getRow(2).values).toEqual([undefined, "NFT-L-00001", "EMP001"]);
    expect(sheet.getRow(3).values).toEqual([undefined, "NFT-L-00002", "EMP002"]);
  });
});

describe("ชื่อไฟล์/ชื่อชีทของรายงาน export", () => {
  it("เป็น LEAVEDESCRIPTION ทั้งคู่", () => {
    expect(LEAVE_REPORT_EXPORT_FILENAME).toBe("LEAVEDESCRIPTION");
    expect(LEAVE_REPORT_EXPORT_SHEET_NAME).toBe("LEAVEDESCRIPTION");
  });
});
