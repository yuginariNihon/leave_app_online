import { createHash } from "crypto";

/**
 * ตัวนับการล็อกอินล้มเหลว **ในหน่วยความจำ** (ไม่ใช้ DB)
 *
 * ทำไมต้องมี: ตาราง `LoginHistory` บังคับ `user_id` (FK) → บันทึกความล้มเหลวของ
 * staff code ที่ "ไม่มีจริง" ไม่ได้ ตัวนับใน DB จึงไม่มีทางรู้จักการยิงรหัสมั่ว
 * ทำให้ (1) IP rate limit ไม่เคยทำงานกับรหัสมั่ว (2) การหน่วง 30 วิ เกิดเฉพาะ
 * บัญชีจริง = ผู้โจมตีอนุมานได้ว่ามีบัญชีนี้ไหม
 *
 * ข้อจำกัดที่ตั้งใจยอมรับ: เก็บแยกตาม process (serverless หลาย instance /
 * cold start = รีเซ็ต) → ใช้เป็น defense-in-depth เสริมตัวนับใน DB ไม่ใช่แทน
 */

export const LOGIN_ATTEMPT_WINDOW_MS = 5 * 60 * 1000;
/** ผิด 5 ครั้งต่อ staff code ภายในหน้าต่างเวลา → หน่วง */
export const LOGIN_IDENTIFIER_LIMIT = 5;
/** ผิด 10 ครั้งต่อ IP ภายในหน้าต่างเวลา → หน่วง */
export const LOGIN_IP_LIMIT = 10;
/** เพดานจำนวน key กัน memory โตจากการยิงรหัสมั่วจำนวนมาก */
const DEFAULT_MAX_KEYS = 5_000;

type Entry = {
  count: number;
  /** เวลาที่ entry หมดอายุ (ไม่เลื่อนตามการยิงเพิ่ม — กัน sliding window) */
  resetAt: number;
};

export type LoginAttemptInput = {
  staffCode: string;
  ipAddress?: string;
};

export type LoginAttemptOptions = {
  windowMs?: number;
  identifierLimit?: number;
  ipLimit?: number;
  maxKeys?: number;
  /** สำหรับเทสต์ — ปกติใช้ Date.now */
  now?: () => number;
};

/** hash staff code ก่อนเก็บ เพื่อไม่ให้รหัสพนักงานดิบค้างในหน่วยความจำ */
function identifierKey(staffCode: string): string {
  const normalized = staffCode.trim().toLowerCase();
  return `id:${createHash("sha256").update(normalized).digest("hex")}`;
}

function ipKey(ipAddress?: string): string | null {
  return ipAddress ? `ip:${ipAddress}` : null;
}

export class LoginAttemptStore {
  private readonly entries = new Map<string, Entry>();
  private readonly windowMs: number;
  private readonly identifierLimit: number;
  private readonly ipLimit: number;
  private readonly maxKeys: number;
  private readonly now: () => number;

  constructor(options: LoginAttemptOptions = {}) {
    this.windowMs = options.windowMs ?? LOGIN_ATTEMPT_WINDOW_MS;
    this.identifierLimit = options.identifierLimit ?? LOGIN_IDENTIFIER_LIMIT;
    this.ipLimit = options.ipLimit ?? LOGIN_IP_LIMIT;
    this.maxKeys = options.maxKeys ?? DEFAULT_MAX_KEYS;
    this.now = options.now ?? Date.now;
  }

  /** ต้องหน่วงคำตอบหรือยัง (เช็คก่อนทำงานหนัก เช่น bcrypt) */
  isBlocked({ staffCode, ipAddress }: LoginAttemptInput): boolean {
    const identifier = this.get(identifierKey(staffCode));
    if (identifier && identifier.count >= this.identifierLimit) return true;

    const key = ipKey(ipAddress);
    const ip = key ? this.get(key) : undefined;
    return Boolean(ip && ip.count >= this.ipLimit);
  }

  recordFailure({ staffCode, ipAddress }: LoginAttemptInput): void {
    this.bump(identifierKey(staffCode));
    const key = ipKey(ipAddress);
    if (key) this.bump(key);
  }

  /** ล็อกอินสำเร็จ → ล้างตัวนับของ staff code นั้น (ตัวนับ IP คงไว้) */
  recordSuccess({ staffCode }: LoginAttemptInput): void {
    this.entries.delete(identifierKey(staffCode));
  }

  /** ใช้ในเทสต์/ตรวจสอบ */
  get size(): number {
    return this.entries.size;
  }

  private get(key: string): Entry | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.resetAt <= this.now()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }

  private bump(key: string): void {
    const existing = this.get(key);
    if (existing) {
      existing.count += 1;
      return;
    }
    if (this.entries.size >= this.maxKeys) this.prune();
    this.entries.set(key, { count: 1, resetAt: this.now() + this.windowMs });
  }

  private prune(): void {
    const now = this.now();
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
    // ยังเต็มอยู่ → ทิ้งรายการที่ถูกเพิ่มก่อน (insertion order)
    let overflow = this.entries.size - this.maxKeys + 1;
    if (overflow <= 0) return;
    for (const key of this.entries.keys()) {
      this.entries.delete(key);
      if (--overflow === 0) break;
    }
  }
}

/** ตัวนับที่ใช้จริงใน `loginAction` (ระดับ process) */
export const loginAttempts = new LoginAttemptStore();
