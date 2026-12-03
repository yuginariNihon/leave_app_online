import { describe, expect, it } from "vitest";
import {
  ELEVATED_ROLE_NAMES,
  canAssignRole,
  hasElevatedRole,
  isElevatedRoleName,
  normalizeRoleName,
} from "@/lib/policy/roles";

describe("role policy — elevated roles", () => {
  it("รู้จัก role ระดับผู้ดูแลระบบ (ไม่สนตัวพิมพ์/ช่องว่าง)", () => {
    for (const name of ELEVATED_ROLE_NAMES) {
      expect(isElevatedRoleName(name)).toBe(true);
      expect(isElevatedRoleName(` ${name.toLowerCase()} `)).toBe(true);
    }
    expect(isElevatedRoleName("Employee")).toBe(false);
    expect(isElevatedRoleName("Approver")).toBe(false);
    expect(isElevatedRoleName("STAFF")).toBe(false);
  });

  it("normalizeRoleName ตัดช่องว่างและทำเป็นตัวพิมพ์ใหญ่", () => {
    expect(normalizeRoleName("  hr ")).toBe("HR");
  });

  it("hasElevatedRole ตรวจจากรายการ role ของผู้ใช้", () => {
    expect(hasElevatedRole(["Employee", "Approver"])).toBe(false);
    expect(hasElevatedRole(["Employee", "hr"])).toBe(true);
    expect(hasElevatedRole([])).toBe(false);
  });

  it("HR กำหนด role ปกติได้ แต่กำหนด elevated ไม่ได้", () => {
    const hr = ["HR"];

    expect(canAssignRole(hr, "Employee")).toBe(true);
    expect(canAssignRole(hr, "Approver")).toBe(true);
    expect(canAssignRole(hr, "HR")).toBe(false);
    expect(canAssignRole(hr, "SUPER_ADMIN")).toBe(false);
    expect(canAssignRole(hr, "Admin")).toBe(false);
  });

  it("SUPER_ADMIN กำหนดได้ทุก role", () => {
    const superAdmin = ["SUPER_ADMIN"];

    expect(canAssignRole(superAdmin, "HR")).toBe(true);
    expect(canAssignRole(superAdmin, "SUPER_ADMIN")).toBe(true);
    expect(canAssignRole(superAdmin, "Admin")).toBe(true);
  });

  it("พนักงานทั่วไปไม่สามารถกำหนด elevated role ได้", () => {
    expect(canAssignRole(["Employee"], "HR")).toBe(false);
    expect(canAssignRole([], "SUPER_ADMIN")).toBe(false);
  });
});
