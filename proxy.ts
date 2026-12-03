import { createHash } from "crypto";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/core/prisma";
import { PAGE_KEY_BY_PREFIX } from "@/lib/policy/menu-config";
import { LOGIN_NEXT_COOKIE, LOGIN_NEXT_MAX_AGE_SECONDS } from "@/lib/auth/loginNextCookie";

const SESSION_COOKIE_NAME = "leave_app_db_session";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Redirects to /login and remembers where the user was heading so loginAction
 * can bring them back after a successful login. `next` = pathname + search
 * (e.g. /dashboard/leave-details?leaveId=abc), stored URL-encoded in an
 * httpOnly cookie with a 5-minute TTL. The value is only ever used by
 * loginAction after strict /dashboard validation — never trusted directly.
 */
function loginRedirect(request: NextRequest): NextResponse {
  const response = NextResponse.redirect(new URL("/login", request.url));
  const next = request.nextUrl.pathname + request.nextUrl.search;
  response.cookies.set(LOGIN_NEXT_COOKIE, encodeURIComponent(next), {
    httpOnly: true,
    sameSite: "strict",
    secure: new URL(request.url).protocol === "https:",
    path: "/",
    maxAge: LOGIN_NEXT_MAX_AGE_SECONDS,
  });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}

type CachedPageRoles = { roles: string[]; expiresAt: number };
const pageRoleCache = new Map<string, CachedPageRoles>();

/**
 * อายุ cache ของสิทธิ์ระดับหน้า (มิลลิวินาที)
 *
 * cache นี้อยู่ในหน่วยความจำของ proxy (แยกจาก route handler และแยกต่อ instance
 * บน serverless) จึงไม่สามารถ invalidate จาก `PUT /api/admin/page-permissions`
 * ได้ → ใช้ TTL สั้นเพื่อจำกัดช่วงที่ "สิทธิ์ที่ถูกถอดยังใช้ได้".
 *
 * หมายเหตุความเสี่ยงจริง: ข้อมูลทุกหน้าดึงผ่าน API ที่อ่าน role จาก DB สดทุก
 * request อยู่แล้ว → ช่วง TTL นี้กระทบแค่การเปิด "หน้า" (shell) ไม่ใช่ข้อมูล
 * เลือก 15 วิ เพราะ proxy มี query session อยู่แล้ว 1 ครั้ง/request; ถ้าไม่ cache
 * เลยจะกลายเป็น 2 round trip ทุกครั้งที่เดินหน้า dashboard (~+100ms)
 */
const PAGE_ROLE_CACHE_TTL_MS = 15_000;

async function getCachedPageRoles(pageKey: string): Promise<string[]> {
  const cached = pageRoleCache.get(pageKey);
  const now = Date.now();
  if (cached && cached.expiresAt > now) return cached.roles;

  const resource = await prisma.pageResource.findUnique({
    where: { page_key: pageKey },
    select: {
      rolePermissions: {
        select: { role: { select: { role_name: true } } },
      },
    },
  });

  const roles = resource?.rolePermissions.map((rp) => rp.role.role_name.toUpperCase()) ?? [];
  pageRoleCache.set(pageKey, { roles, expiresAt: now + PAGE_ROLE_CACHE_TTL_MS });
  return roles;
}

export async function proxy(request: NextRequest) {
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);
  const { pathname } = request.nextUrl;
  let roleNames: string[] = [];

  // Auth check
  if (pathname.startsWith("/dashboard") && !hasSession) {
    return loginRedirect(request);
  }

  if (pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Session checks — single DB lookup per request covering:
  // (1) force-change-password guard, (2) HR dashboard redirect, (3) HR dashboard guard
  if (hasSession && pathname.startsWith("/dashboard") && pathname !== "/dashboard/reset-password") {
    try {
      const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
      if (token) {
        const session = await prisma.session.findUnique({
          where: { token: hashToken(token) },
          select: {
            expires_at: true,
            user: {
              select: {
                force_change_password: true,
                staff: {
                  select: {
                    staffRoles: {
                      select: { role: { select: { role_name: true } } },
                    },
                  },
                },
              },
            },
          },
        });

        const isValid = !!session && session.expires_at.getTime() >= Date.now();
        roleNames = session?.user?.staff?.staffRoles?.map((sr) => sr.role.role_name.toUpperCase()) ?? [];
        const isHR = roleNames.includes("HR") || roleNames.includes("SUPER_ADMIN");

        if (!isValid) {
          return loginRedirect(request);
        }

        // Forced password changes apply to every dashboard route, including
        // the HR dashboard.
        if (session.user?.force_change_password) {
          return NextResponse.redirect(new URL("/dashboard/reset-password?force=true", request.url));
        }

        if (pathname === "/dashboard/hr") {
          // HR dashboard guard — only HR or SUPER_ADMIN
          if (!isHR) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
          }
        } else {
          // HR dashboard redirect — HR/SUPER_ADMIN users should go to /dashboard/hr
          if (pathname === "/dashboard" && isHR) {
            return NextResponse.redirect(new URL("/dashboard/hr", request.url));
          }
        }
      }
    } catch {
      // DB unavailable — fail closed. Never let a request through without a
      // validated session (e.g. the force-change-password guard must not be
      // bypassed temporarily). Redirect to /login; the server error page is
      // avoided so the user isn't left guessing.
      return loginRedirect(request);
    }
  }

  // Permission check — only for protected dashboard pages (skip /dashboard, /dashboard/hr and /dashboard/reset-password, already handled above)
  if (
    hasSession &&
    pathname.startsWith("/dashboard") &&
    pathname !== "/dashboard" &&
    pathname !== "/dashboard/hr" &&
    pathname !== "/dashboard/reset-password"
  ) {
    const match = PAGE_KEY_BY_PREFIX.find(([prefix]) => pathname.startsWith(prefix));
    if (!match) {
      // Default-deny: path ที่ไม่ลงทะเบียนใน MENU_ITEMS ต้องไม่ถูกเปิดด้วย
      // session อย่างเดียว (เดิม `if (match)` ปล่อยผ่าน = หน้าใหม่ที่ลืมลงทะเบียน
      // เมนูจะเปิดให้ผู้ใช้ที่ล็อกอินแล้วทุกคน)
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    const pageKey = match[1];
    try {
      // SUPER_ADMIN bypasses page-level permission checks (original behavior).
      if (roleNames.includes("SUPER_ADMIN")) {
        // allowed
      } else {
        const allowedRoles = await getCachedPageRoles(pageKey);
        const allowed = allowedRoles.some((r) => roleNames.includes(r));
        if (!allowed) {
          return NextResponse.redirect(new URL("/dashboard", request.url));
        }
      }
    } catch {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/dashboard", "/dashboard/:path*"],
};
