import { DEFAULT_PAGE_PERMISSIONS } from "@/lib/policy/menu-config";

/**
 * ตรรกะ "sync ตาราง PageResource กับ MENU_ITEMS" แบบบริสุทธิ์ (ไม่แตะ DB)
 * แยกออกมาเพื่อให้เทสต์ได้โดยไม่ต้องมี Prisma/DB
 */

export type PageDefault = {
  pageKey: string;
  pageName: string;
  groupName: string;
  defaultRoleNames: string[];
};

export type ExistingPageRow = {
  pageKey: string;
  pageName: string;
  groupName: string;
};

export type PageSyncPlan = {
  /** หน้าที่ "ยังไม่มีแถวใน DB" → สร้างใหม่ + ให้ default role */
  toCreate: PageDefault[];
  /** หน้าที่มีอยู่แล้วแต่ชื่อ/กลุ่มเปลี่ยน → แก้ metadata เท่านั้น (ห้ามแตะ role) */
  toUpdateMeta: { pageKey: string; pageName: string; groupName: string }[];
};

/**
 * กติกาสำคัญ: **หน้าที่มีอยู่แล้วจะไม่ถูกเพิ่ม role ใด ๆ ให้อัตโนมัติ** เพราะ
 * การถอดสิทธิ์ผ่านหน้า "จัดการสิทธิ์การเข้าถึงหน้า" ต้องอยู่ถาวร ไม่ถูก seed
 * ใส่กลับในรอบถัดไป
 */
export function planPageSync(
  existing: readonly ExistingPageRow[],
  defaults: readonly PageDefault[] = DEFAULT_PAGE_PERMISSIONS,
): PageSyncPlan {
  const byKey = new Map(existing.map((row) => [row.pageKey, row]));
  const plan: PageSyncPlan = { toCreate: [], toUpdateMeta: [] };

  for (const page of defaults) {
    const current = byKey.get(page.pageKey);
    if (!current) {
      plan.toCreate.push(page);
      continue;
    }
    if (current.pageName !== page.pageName || current.groupName !== page.groupName) {
      plan.toUpdateMeta.push({
        pageKey: page.pageKey,
        pageName: page.pageName,
        groupName: page.groupName,
      });
    }
  }

  return plan;
}
