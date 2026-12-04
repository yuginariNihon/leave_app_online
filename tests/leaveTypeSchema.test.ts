import { describe, expect, it } from "vitest";
import { createLeaveTypeSchema, updateLeaveTypeSchema } from "@/lib/schemas";

describe("LeaveType paidValue schema", () => {
  it("รับเปอร์เซ็นการจ่าย 0-100 และ coerce จาก string", () => {
    expect(
      createLeaveTypeSchema.parse({ leaveTypeName: "ลาป่วย", paidValue: "50" }).paidValue,
    ).toBe(50);
    expect(
      updateLeaveTypeSchema.parse({ leaveTypeName: "ลาป่วย", paidValue: 0 }).paidValue,
    ).toBe(0);
    expect(
      updateLeaveTypeSchema.parse({ leaveTypeName: "ลาป่วย", paidValue: 100 }).paidValue,
    ).toBe(100);
  });

  it("ไม่ระบุ paidValue ได้ (optional)", () => {
    expect(
      createLeaveTypeSchema.parse({ leaveTypeName: "ลาป่วย" }).paidValue,
    ).toBeUndefined();
  });

  it("ปฏิเสธค่านอกช่วง 0-100 และค่าที่ไม่ใช่จำนวนเต็ม", () => {
    expect(
      createLeaveTypeSchema.safeParse({ leaveTypeName: "ลาป่วย", paidValue: -1 }).success,
    ).toBe(false);
    expect(
      createLeaveTypeSchema.safeParse({ leaveTypeName: "ลาป่วย", paidValue: 101 }).success,
    ).toBe(false);
    expect(
      createLeaveTypeSchema.safeParse({ leaveTypeName: "ลาป่วย", paidValue: 50.5 }).success,
    ).toBe(false);
  });
});
