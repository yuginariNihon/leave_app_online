"use server";

import bcrypt from "bcryptjs";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { headers, cookies } from "next/headers";
import { DUMMY_PASSWORD_HASH, createSession, deleteSession } from "@/lib/auth";
import { LOGIN_NEXT_COOKIE, safeNextPath } from "@/lib/auth/loginNextCookie";
import { loginAttempts } from "@/lib/auth/loginAttempts";
import { prisma } from "@/lib/core/prisma";
import { logger } from "@/lib/core/logger";
import {
  findUserByStaffCode,
  createLoginHistory,
  updateLastLogin,
} from "@/lib/services/admin/userService";

export type LoginState = {
  message?: string;
};

const RATE_LIMIT_DELAY_MS = 30_000;

/**
 * ทุกคำตอบ "ล้มเหลว" ต้องใช้เวลาไม่น้อยกว่านี้
 *
 * เพื่อกลบส่วนต่างระหว่าง "ไม่พบ staff code" (ไม่มี bcrypt/count ใน DB) กับ
 * "รหัสผ่านผิด" — ถ้าเวลาต่างกันชัด ผู้โจมตีจะอนุมานได้ว่ามีบัญชีนี้ในระบบไหม
 */
const MIN_FAILURE_RESPONSE_MS = 400;

/** ข้อความเดียวกันทุกกรณีที่ล้มเหลว (ห้ามแยกข้อความตามสาเหตุ) */
const INVALID_CREDENTIALS = "Invalid login credentials.";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function padFailureResponse(startedAt: number): Promise<void> {
  const remaining = MIN_FAILURE_RESPONSE_MS - (Date.now() - startedAt);
  if (remaining > 0) await sleep(remaining);
}

/**
 * เขียน audit log **หลัง** ส่ง response แล้ว (`after`)
 *
 * ทำทั้งเคสสำเร็จ/ล้มเหลว เพราะถ้าเขียนแบบ await เฉพาะเคสที่มี user จริง
 * เวลาตอบสนองจะต่างกัน = รั่วข้อมูลว่ามีบัญชีนี้หรือไม่
 */
function scheduleLoginHistory(entry: {
  userId: string;
  success: boolean;
  ipAddress?: string;
  userAgent?: string;
  touchLastLogin?: boolean;
}): void {
  after(async () => {
    try {
      await createLoginHistory(
        entry.userId,
        "password",
        entry.success,
        entry.ipAddress,
        entry.userAgent,
      );
      if (entry.touchLastLogin) await updateLastLogin(entry.userId);
    } catch (error) {
      logger.error("login", "post-login write failed", error);
    }
  });
}

export async function loginAction(
  _state: LoginState,
  formData: FormData
): Promise<LoginState> {
  const startedAt = Date.now();
  const staffCode = String(formData.get("identifier") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const headersList = await headers();
  const ipAddress = headersList.get("x-forwarded-for")?.split(",")[0].trim() || undefined;
  const userAgent = headersList.get("user-agent") || undefined;

  // Read the remembered destination once and always clear it — a stale value
  // must never leak into a later login attempt.
  const cookieStore = await cookies();
  const nextRaw = cookieStore.get(LOGIN_NEXT_COOKIE)?.value;
  cookieStore.delete(LOGIN_NEXT_COOKIE);
  const nextPath = safeNextPath(nextRaw);

  if (!staffCode || !password) {
    return { message: "Please enter your employee ID and password." };
  }

  // ด่านแรก (ถูกและไม่แตะ DB): ตัวนับในหน่วยความจำ — รู้จักรหัสมั่วด้วย
  // ต่างจากตัวนับใน DB ที่บันทึกได้เฉพาะ user ที่มีจริง (LoginHistory.user_id เป็น FK)
  if (loginAttempts.isBlocked({ staffCode, ipAddress })) {
    await sleep(RATE_LIMIT_DELAY_MS);
    return { message: INVALID_CREDENTIALS };
  }

  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);

  // Group 1: Parallel — IP rate limit + user lookup
  const [ipFailures, user] = await Promise.all([
    ipAddress
      ? prisma.loginHistory.count({
          where: {
            ip_address: ipAddress,
            is_success: false,
            login_at: { gte: fiveMinutesAgo },
          },
        })
      : Promise.resolve(0),
    findUserByStaffCode(staffCode),
  ]);

  if (ipFailures >= 10) {
    loginAttempts.recordFailure({ staffCode, ipAddress });
    await sleep(RATE_LIMIT_DELAY_MS);
    return { message: INVALID_CREDENTIALS };
  }

  // Group 2: bcrypt + ตัวนับ fail ระดับ user — ขนานกัน (เดิมทำเรียงกัน = เสียเวลาเพิ่ม 1 round trip)
  // ไม่พบผู้ใช้ → เทียบกับ hash ปลอมเพื่อให้ภาระงาน (และเวลา) เท่ากับเคสจริง
  const [passwordMatches, recentFailures] = await Promise.all([
    bcrypt.compare(password, user?.password_hash ?? DUMMY_PASSWORD_HASH),
    user
      ? prisma.loginHistory.count({
          where: {
            user_id: user.user_id,
            is_success: false,
            login_at: { gte: fiveMinutesAgo },
          },
        })
      : Promise.resolve(0),
  ]);

  if (recentFailures >= 5) {
    loginAttempts.recordFailure({ staffCode, ipAddress });
    await sleep(RATE_LIMIT_DELAY_MS);
    return { message: INVALID_CREDENTIALS };
  }

  if (!user || !user.is_active || !user.staff?.is_active || !passwordMatches) {
    loginAttempts.recordFailure({ staffCode, ipAddress });
    if (user) {
      scheduleLoginHistory({ userId: user.user_id, success: false, ipAddress, userAgent });
    }
    await padFailureResponse(startedAt);
    return { message: INVALID_CREDENTIALS };
  }

  // ผ่านการยืนยันตัวตนแล้ว — ผู้ใช้ที่ผ่านจุดนี้ `user`/`user.staff` ไม่เป็น null
  loginAttempts.recordSuccess({ staffCode });
  scheduleLoginHistory({
    userId: user.user_id,
    success: true,
    ipAddress,
    userAgent,
    touchLastLogin: true,
  });

  // Group 3: role lookup (ต้องรอผลก่อนสร้าง session)
  const staffRoles = await prisma.staffRole.findMany({
    where: { staff_id: user.staff.staff_id },
    include: { role: { select: { role_name: true } } },
  });

  const isHR = staffRoles.some((r) => r.role.role_name === "HR" || r.role.role_name === "SUPER_ADMIN");

  await createSession({
    userId: user.user_id,
    staffId: user.staff.staff_id,
    staffCode: user.staff.staff_code,
    name: user.staff.name,
    email: user.email ?? "",
    roles: staffRoles.map((sr) => sr.role.role_name),
    forceChangePassword: user.force_change_password,
  });

  if (user.force_change_password) {
    redirect("/dashboard/reset-password?force=true");
  }

  redirect(nextPath ?? (isHR ? "/dashboard/hr" : "/dashboard"));
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
