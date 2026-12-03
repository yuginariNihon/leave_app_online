import { describe, expect, it } from "vitest";
import { compareHref } from "@/lib/core/url";

// URL ปัจจุบันส่งมาแบบเต็ม (window.location.href) — ปลายทางเป็น path ที่ขึ้นต้นด้วย "/"
const CURRENT = "http://localhost:3000/dashboard/hr";

describe("compareHref", () => {
  it("คืน same เมื่อ path และ query ตรงกันเป๊ะ", () => {
    expect(compareHref(CURRENT, "/dashboard/hr")).toBe("same");
    expect(compareHref("http://localhost:3000/a?x=1&y=2", "/a?x=1&y=2")).toBe("same");
    expect(compareHref("http://localhost:3000/a", "/a")).toBe("same");
  });

  it("คืน same-path เมื่อ path เดิมแต่ query ต่าง (เคสแถบ progress ค้าง)", () => {
    expect(
      compareHref(
        "http://localhost:3000/dashboard/approval-requests/history",
        "/dashboard/approval-requests/history?roleType=hr",
      ),
    ).toBe("same-path");
    expect(
      compareHref(
        "http://localhost:3000/dashboard/leave-history?requestResult=success",
        "/dashboard/leave-history",
      ),
    ).toBe("same-path");
  });

  it("คืน different เมื่อ path ต่างกัน", () => {
    expect(compareHref(CURRENT, "/dashboard/hr/staff-list")).toBe("different");
    expect(compareHref(CURRENT, "/dashboard")).toBe("different");
    expect(compareHref(CURRENT, "/dashboard/hr/")).toBe("same");
  });

  it("ไม่สน slash ท้าย path", () => {
    expect(compareHref("http://localhost:3000/dashboard/hr/", "/dashboard/hr")).toBe("same");
    expect(compareHref("http://localhost:3000/", "/")).toBe("same");
  });

  it("ไม่สน hash", () => {
    expect(compareHref(CURRENT, "/dashboard/hr#top")).toBe("same");
  });

  it("รองรับ absolute URL ที่ origin เดียวกัน", () => {
    expect(compareHref(CURRENT, "http://localhost:3000/dashboard/hr")).toBe("same");
    expect(compareHref(CURRENT, "http://localhost:3000/dashboard/hr?x=1")).toBe("same-path");
  });

  it("แปลงไม่ได้ → different (ให้เริ่มแถบไว้ก่อน ดีกว่าค้าง)", () => {
    expect(compareHref(CURRENT, "http://[bad")).toBe("different");
  });
});
