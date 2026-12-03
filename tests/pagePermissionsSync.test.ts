import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_PERMISSIONS, MENU_ITEMS } from "@/lib/policy/menu-config";
import { planPageSync, type PageDefault, type ExistingPageRow } from "@/lib/policy/page-sync";

const defaults: PageDefault[] = [
  {
    pageKey: "manage_users",
    pageName: "จัดการผู้ใช้",
    groupName: "จัดการระบบ",
    defaultRoleNames: ["HR", "SUPER_ADMIN"],
  },
  {
    pageKey: "manage_roles",
    pageName: "จัดการบทบาทพนักงาน",
    groupName: "จัดการระบบ",
    defaultRoleNames: ["SUPER_ADMIN"],
  },
];

describe("planPageSync — หน้าที่มีอยู่แล้วต้องไม่ถูก grant role ซ้ำ", () => {
  it("หน้าเดิมที่ถูกถอด role ไปแล้ว → ไม่ถูกแตะเลย", () => {
    const existing: ExistingPageRow[] = [
      { pageKey: "manage_users", pageName: "จัดการผู้ใช้", groupName: "จัดการระบบ" },
      { pageKey: "manage_roles", pageName: "จัดการบทบาทพนักงาน", groupName: "จัดการระบบ" },
    ];

    const plan = planPageSync(existing, defaults);

    expect(plan.toCreate).toEqual([]);
    expect(plan.toUpdateMeta).toEqual([]);
    // หน้าที่มีอยู่แล้วไม่ถูกใส่กลับเข้า toCreate → ไม่มีทาง re-grant
    expect(plan.toCreate.some((page) => page.pageKey === "manage_users")).toBe(false);
  });

  it("pageKey ใหม่ → สร้างพร้อม default role", () => {
    const plan = planPageSync([], defaults);

    expect(plan.toCreate.map((page) => page.pageKey)).toEqual([
      "manage_users",
      "manage_roles",
    ]);
    expect(plan.toCreate[0].defaultRoleNames).toEqual(["HR", "SUPER_ADMIN"]);
    expect(plan.toUpdateMeta).toEqual([]);
  });

  it("ชื่อ/กลุ่มเปลี่ยน → แก้ metadata เท่านั้น ไม่สร้างใหม่", () => {
    const existing: ExistingPageRow[] = [
      { pageKey: "manage_users", pageName: "ชื่อเก่า", groupName: "กลุ่มเก่า" },
      { pageKey: "manage_roles", pageName: "จัดการบทบาทพนักงาน", groupName: "จัดการระบบ" },
    ];

    const plan = planPageSync(existing, defaults);

    expect(plan.toCreate).toEqual([]);
    expect(plan.toUpdateMeta).toEqual([
      { pageKey: "manage_users", pageName: "จัดการผู้ใช้", groupName: "จัดการระบบ" },
    ]);
  });

  it("idempotent — รันซ้ำเมื่อครบทุกหน้าแล้วไม่มีงานเหลือ", () => {
    const existing: ExistingPageRow[] = defaults.map((page) => ({
      pageKey: page.pageKey,
      pageName: page.pageName,
      groupName: page.groupName,
    }));

    const plan = planPageSync(existing, defaults);

    expect(plan).toEqual({ toCreate: [], toUpdateMeta: [] });
  });
});

describe("DEFAULT_PAGE_PERMISSIONS", () => {
  it("มี pageKey ครบทุกเมนูและไม่ซ้ำ", () => {
    const keys = DEFAULT_PAGE_PERMISSIONS.map((page) => page.pageKey);

    expect(keys).toHaveLength(MENU_ITEMS.length);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("planPageSync ใช้ค่า default ของโปรเจกต์เมื่อไม่ส่ง defaults", () => {
    const plan = planPageSync([]);

    expect(plan.toCreate).toHaveLength(DEFAULT_PAGE_PERMISSIONS.length);
  });
});
