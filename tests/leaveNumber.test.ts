import { describe, expect, it } from "vitest";
import { formatLeaveNo } from "@/lib/services/leave/leaveNumberService";

describe("formatLeaveNo", () => {
  it("ใช้รูปแบบ NFT-L- ตามด้วยลำดับ 5 หลัก", () => {
    expect(formatLeaveNo(1)).toBe("NFT-L-00001");
    expect(formatLeaveNo(42)).toBe("NFT-L-00042");
    expect(formatLeaveNo(12345)).toBe("NFT-L-12345");
  });

  it("ไม่ตัดเลขเมื่อลำดับเกิน 5 หลัก", () => {
    expect(formatLeaveNo(123456)).toBe("NFT-L-123456");
  });
});
