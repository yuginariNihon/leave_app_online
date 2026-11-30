import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { MENU_ITEMS, PAGE_KEY_BY_PREFIX } from "@/lib/policy/menu-config";

const APP_DIR = join(process.cwd(), "app");
const DASHBOARD_DIR = join(APP_DIR, "dashboard");

/**
 * path ที่ proxy ข้ามการเช็คสิทธิ์ระดับหน้าโดยเจตนา
 * (จัดการแยกในบล็อก session / หน้าของตัวเอง)
 */
const ALWAYS_ALLOWED = ["/dashboard", "/dashboard/hr", "/dashboard/reset-password"];

function collectPageFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectPageFiles(full, out);
    } else if (entry.name === "page.tsx") {
      out.push(full);
    }
  }
  return out;
}

function toRoute(file: string): string {
  const segments = relative(APP_DIR, file)
    .split(sep)
    .slice(0, -1) // ตัด "page.tsx"
    .filter((segment) => !segment.startsWith("(") && !segment.startsWith("@")); // route group / parallel route
  return "/" + segments.join("/");
}

describe("dashboard route coverage (proxy default-deny)", () => {
  const routes = collectPageFiles(DASHBOARD_DIR).map(toRoute).sort();

  it("พบหน้าใน app/dashboard", () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  it("ทุกหน้าใน app/dashboard ถูกคุ้มครองด้วย PAGE_KEY_BY_PREFIX หรือ allow-list", () => {
    const uncovered = routes.filter(
      (route) =>
        !ALWAYS_ALLOWED.includes(route) &&
        !PAGE_KEY_BY_PREFIX.some(([prefix]) => route.startsWith(prefix)),
    );

    // ถ้าเทสต์นี้พัง = มีหน้าใหม่ที่ยังไม่ลงทะเบียนใน MENU_ITEMS
    // ซึ่ง proxy จะ redirect กลับ /dashboard (default-deny)
    expect(uncovered).toEqual([]);
  });

  it("ทุกเมนู match prefix ของตัวเอง (ไม่มี prefix สั้นกว่าทับ)", () => {
    for (const item of MENU_ITEMS) {
      const match = PAGE_KEY_BY_PREFIX.find(([prefix]) => item.path.startsWith(prefix));
      expect(match?.[1], `menu ${item.path}`).toBe(item.pageKey);
    }
  });

  it("PAGE_KEY_BY_PREFIX เรียงยาว → สั้น (longest-first)", () => {
    const lengths = PAGE_KEY_BY_PREFIX.map(([prefix]) => prefix.length);
    const sorted = [...lengths].sort((a, b) => b - a);
    expect(lengths).toEqual(sorted);
  });

  it("allow-list ทุก path มีหน้า page.tsx จริง", () => {
    for (const route of ALWAYS_ALLOWED) {
      expect(routes, `${route} ต้องมีอยู่จริง`).toContain(route);
    }
  });
});
