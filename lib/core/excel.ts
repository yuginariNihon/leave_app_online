import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

export type XlsxOptions = {
  /** ชื่อชีทในไฟล์ Excel */
  sheetName: string;
  columns: string[];
  rows: () => AsyncIterable<string[]>;
};

/**
 * สร้างไฟล์ .xlsx เป็น buffer จากข้อมูลที่ไหลเข้ามาแบบ async iterable
 *
 * แยกจาก `xlsxResponse` เพื่อให้เทสต์อ่าน workbook กลับมาตรวจได้โดยไม่ต้อง
 * ผ่าน HTTP
 */
export async function buildXlsxBuffer({
  sheetName,
  columns,
  rows,
}: XlsxOptions): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(sheetName);

  sheet.addRow(columns);
  sheet.getRow(1).font = { bold: true };

  for await (const row of rows()) {
    sheet.addRow(row);
  }

  return (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
}

export type XlsxResponseOptions = XlsxOptions & {
  /** ชื่อไฟล์ที่ดาวน์โหลด (ไม่ต้องใส่ .xlsx) */
  filename: string;
};

/**
 * ส่งไฟล์ .xlsx เป็น attachment
 *
 * ต่างจาก `csvStreamResponse` ตรงที่ต้องประกอบ workbook ให้เสร็จก่อนส่ง
 * (Excel ต้องมี central directory ของ ZIP) — เหมาะกับรายงานที่มีจำนวนแถว
 * ระดับหลักพัน ไม่ใช่ export ขนาดใหญ่ระดับล้านแถว
 */
export async function xlsxResponse({
  filename,
  sheetName,
  columns,
  rows,
}: XlsxResponseOptions): Promise<NextResponse> {
  const data = await buildXlsxBuffer({ sheetName, columns, rows });
  const safeName = filename.replace(/[^\w-]/g, "_");

  return new NextResponse(data, {    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${safeName}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
