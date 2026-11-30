/**
 * ชื่อ role ที่ให้สิทธิ์ระดับผู้ดูแลระบบ
 *
 * ใช้เป็นรายการกลางสำหรับ "ใครมีสิทธิ์ให้ role นี้กับคนอื่น" — ก่อนหน้านี้
 * เงื่อนไข `=== "HR" || === "SUPER_ADMIN"` กระจายอยู่หลาย route ทำให้มีโอกาส
 * ลืมใน route ใหม่. `Admin` ถูกนับเป็น elevated ด้วยแม้ปัจจุบันยังไม่ผูกสิทธิ์หน้าใด
 * (defensive: กันการ grant role ที่อาจถูกให้สิทธิ์ในอนาคต)
 */
export const ELEVATED_ROLE_NAMES = ["SUPER_ADMIN", "HR", "ADMIN"] as const;

export function normalizeRoleName(name: string): string {
  return name.trim().toUpperCase();
}

export function isElevatedRoleName(name: string): boolean {
  const normalized = normalizeRoleName(name);
  return (ELEVATED_ROLE_NAMES as readonly string[]).includes(normalized);
}

export function hasElevatedRole(roleNames: readonly string[]): boolean {
  return roleNames.some((role) => isElevatedRoleName(role));
}

/**
 * ผู้กระทำคนนี้ให้ role นี้ได้หรือไม่
 *
 * - role ปกติ (Employee/Approver/STAFF/…) → ให้ได้เสมอ
 * - role elevated → เฉพาะ SUPER_ADMIN เท่านั้น (HR ให้ HR/SUPER_ADMIN ไม่ได้)
 */
export function canAssignRole(actorRoles: readonly string[], roleName: string): boolean {
  if (!isElevatedRoleName(roleName)) return true;
  return actorRoles.some((role) => normalizeRoleName(role) === "SUPER_ADMIN");
}
