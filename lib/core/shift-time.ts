/**
 * คำนวณช่วงเวลาของ "ลาครึ่งวัน" จากกะ
 *
 * กติกา: ครึ่งวัน = 4 ชั่วโมง
 *  - ครึ่งเช้า  = เวลาเข้ากะ → +4 ชม.
 *  - ครึ่งบ่าย  = เวลาออกกะ −4 ชม. → เวลาออกกะ
 *
 * ถ้ากะสั้นกว่า 8 ชม. (จะทำให้สองครึ่งทับกัน) → แบ่งครึ่งตามความยาวจริงของกะ
 * เพื่อให้เช้า/บ่ายต่อกันพอดีโดยไม่ทับกัน
 *
 * หมายเหตุ: กะข้ามคืน (end <= start) ยังไม่รองรับ → คืน null
 */

export type HalfDayPeriod = "morning" | "afternoon";

export type TimeWindow = {
  /** HH:mm */
  startTime: string;
  /** HH:mm */
  endTime: string;
};

const HALF_DAY_MINUTES = 4 * 60;
const FULL_DAY_MINUTES = 8 * 60;

function toMinutes(time: string | null | undefined): number | null {
  if (!time) return null;
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** ช่วงเวลาของครึ่งวันที่คำนวณจากกะ (null = กะไม่ถูกต้อง/ข้ามคืน) */
export function getHalfDayWindow(
  shiftStart: string,
  shiftEnd: string,
  period: HalfDayPeriod,
): TimeWindow | null {
  const start = toMinutes(shiftStart);
  const end = toMinutes(shiftEnd);
  if (start === null || end === null || end <= start) return null;

  const duration = end - start;
  const half =
    duration >= FULL_DAY_MINUTES
      ? HALF_DAY_MINUTES
      : Math.round(duration / 2);

  if (period === "morning") {
    return { startTime: fromMinutes(start), endTime: fromMinutes(start + half) };
  }
  return { startTime: fromMinutes(end - half), endTime: fromMinutes(end) };
}

/** จำนวนชั่วโมงของช่วงเวลาที่กำหนด (ทศนิยม 2 ตำแหน่ง) */
export function getWindowHours(window: TimeWindow | null): number {
  if (!window) return 0;
  const start = toMinutes(window.startTime);
  const end = toMinutes(window.endTime);
  if (start === null || end === null || end <= start) return 0;
  return Math.round(((end - start) / 60) * 100) / 100;
}
