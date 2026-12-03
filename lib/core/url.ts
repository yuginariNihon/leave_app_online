/**
 * เครื่องมือเทียบ URL — ใช้ตัดสินว่า "แถบ progress ควรเริ่มไหม"
 *
 * เหตุผล: `finish()` ของแถบ progress ถูกเรียกเมื่อ `usePathname()` เปลี่ยนเท่านั้น
 * ถ้าเรา `start()` แล้วไปยัง pathname เดิม (เช่นกดเมนูหน้าที่กำลังเปิดอยู่ หรือเปลี่ยนแค่ query)
 * pathname จะไม่เปลี่ยน → ไม่มี `finish()` → แถบค้างที่ 90%
 *
 * `compareHref` จึงบอกได้ 3 ระดับ:
 * - `same`      : URL เดียวกันเป๊ะ → ไม่ต้องทำอะไรเลย
 * - `same-path` : path เดียวกัน ต่างแค่ query/hash → ห้าม start (pathname ไม่เปลี่ยน)
 * - `different` : ต่าง path → start ได้ตามปกติ
 */

export type HrefRelation = "same" | "same-path" | "different";

/** base ปลอมสำหรับ resolve path สัมพัทธ์ (ตัวจริงใช้ window.location.href) */
const DEFAULT_BASE = "http://localhost";

function parse(href: string, base: string): URL | null {
  try {
    return new URL(href, base);
  } catch {
    return null;
  }
}

/** Next ตัด `/` ท้ายให้เอง (trailingSlash: false) — เทียบแบบไม่สน `/` ท้าย */
function normalizePath(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function compareHref(
  current: string,
  target: string,
  base: string = DEFAULT_BASE,
): HrefRelation {
  const from = parse(current, base);
  const to = parse(target, base);
  // แปลงไม่ได้ = ตัดสินใจไม่ได้ → ปล่อยให้ start (ปลอดภัยกว่า: ผู้ใช้ได้ feedback)
  if (!from || !to) return "different";

  if (normalizePath(from.pathname) !== normalizePath(to.pathname)) return "different";

  return from.search === to.search ? "same" : "same-path";
}
