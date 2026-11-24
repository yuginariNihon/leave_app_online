import { beforeEach, describe, expect, it } from "vitest";
import {
  LoginAttemptStore,
  LOGIN_ATTEMPT_WINDOW_MS,
  LOGIN_IDENTIFIER_LIMIT,
  LOGIN_IP_LIMIT,
} from "@/lib/auth/loginAttempts";

/** นาฬิกาปลอม — ขยับได้เพื่อทดสอบหน้าต่างเวลา */
let now = 0;
let store: LoginAttemptStore;

beforeEach(() => {
  now = 1_000_000;
  store = new LoginAttemptStore({ now: () => now });
});

describe("LoginAttemptStore — ตัวนับราย staff code", () => {
  it("บล็อกเมื่อผิดครบ 5 ครั้ง (และยังไม่บล็อกที่ 4)", () => {
    const input = { staffCode: "EMP-001", ipAddress: "10.0.0.1" };

    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT - 1; i += 1) {
      expect(store.isBlocked(input)).toBe(false);
      store.recordFailure(input);
    }
    expect(store.isBlocked(input)).toBe(false);

    store.recordFailure(input);
    expect(store.isBlocked(input)).toBe(true);
  });

  it("บล็อกได้แม้ staff code ไม่มีจริง (สิ่งที่ DB ทำไม่ได้เพราะ FK user_id)", () => {
    const input = { staffCode: "NOT-A-REAL-CODE" };
    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT; i += 1) store.recordFailure(input);
    expect(store.isBlocked(input)).toBe(true);
  });

  it("ไม่สนตัวพิมพ์และช่องว่างหัวท้าย", () => {
    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT; i += 1) {
      store.recordFailure({ staffCode: "emp-001" });
    }
    expect(store.isBlocked({ staffCode: "  EMP-001 " })).toBe(true);
  });

  it("พ้นหน้าต่างเวลา 5 นาที → ปลดบล็อกเอง", () => {
    const input = { staffCode: "EMP-002" };
    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT; i += 1) store.recordFailure(input);
    expect(store.isBlocked(input)).toBe(true);

    now += LOGIN_ATTEMPT_WINDOW_MS - 1;
    expect(store.isBlocked(input)).toBe(true);

    now += 2;
    expect(store.isBlocked(input)).toBe(false);
    expect(store.size).toBe(0);
  });

  it("ล็อกอินสำเร็จ → ล้างตัวนับของ staff code นั้น", () => {
    const input = { staffCode: "EMP-003", ipAddress: "10.0.0.3" };
    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT; i += 1) store.recordFailure(input);
    expect(store.isBlocked(input)).toBe(true);

    store.recordSuccess({ staffCode: "EMP-003" });
    expect(store.isBlocked(input)).toBe(false);
  });
});

describe("LoginAttemptStore — ตัวนับราย IP", () => {
  it("บล็อกที่ 10 ครั้งจาก IP เดียวกัน แม้เปลี่ยน staff code ทุกครั้ง", () => {
    const ipAddress = "203.0.113.9";
    for (let i = 0; i < LOGIN_IP_LIMIT - 1; i += 1) {
      const input = { staffCode: `EMP-${i}`, ipAddress };
      expect(store.isBlocked(input)).toBe(false);
      store.recordFailure(input);
    }

    const tenth = { staffCode: "EMP-99", ipAddress };
    expect(store.isBlocked(tenth)).toBe(false);
    store.recordFailure(tenth);
    expect(store.isBlocked({ staffCode: "EMP-100", ipAddress })).toBe(true);
  });

  it("ไม่บันทึก IP เมื่อไม่ได้ส่งมา (นับเฉพาะ key ของ staff code)", () => {
    for (let i = 0; i < LOGIN_IP_LIMIT + 5; i += 1) {
      store.recordFailure({ staffCode: `EMP-${i}` });
    }
    // แต่ละ code ผิดคนละ 1 ครั้ง → ไม่มีใครถูกบล็อก
    expect(store.isBlocked({ staffCode: "EMP-0" })).toBe(false);
    expect(store.size).toBe(LOGIN_IP_LIMIT + 5);
  });

  it("ล็อกอินสำเร็จไม่ล้างตัวนับ IP (ความล้มเหลวของ IP อื่นยังนับอยู่)", () => {
    const ipAddress = "198.51.100.7";
    for (let i = 0; i < LOGIN_IDENTIFIER_LIMIT; i += 1) {
      store.recordFailure({ staffCode: "EMP-004", ipAddress });
    }
    store.recordSuccess({ staffCode: "EMP-004" });

    // ตัวนับ code ถูกล้าง แต่ IP ยังมี 5 ครั้ง
    expect(store.isBlocked({ staffCode: "EMP-004", ipAddress })).toBe(false);
    for (let i = 0; i < LOGIN_IP_LIMIT - LOGIN_IDENTIFIER_LIMIT; i += 1) {
      store.recordFailure({ staffCode: `EMP-x-${i}`, ipAddress });
    }
    expect(store.isBlocked({ staffCode: "EMP-y", ipAddress })).toBe(true);
  });
});

describe("LoginAttemptStore — เพดานหน่วยความจำ", () => {
  it("ไม่โตเกิน maxKeys (ทิ้ง key เก่าสุดก่อน)", () => {
    const small = new LoginAttemptStore({ maxKeys: 3, now: () => now });
    for (let i = 0; i < 10; i += 1) {
      small.recordFailure({ staffCode: `EMP-${i}` });
    }
    expect(small.size).toBeLessThanOrEqual(3);
  });
});
