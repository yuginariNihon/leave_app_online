import { describe, expect, it } from "vitest";
import {
  getHalfDayWindow,
  getWindowHours,
} from "@/lib/core/shift-time";
import { periodsConflict, type LeaveConflictTarget } from "@/lib/services/leaveService";
import { leaveFormSchema } from "@/lib/schemas";

describe("getHalfDayWindow", () => {
  it("takes the first 4 hours for morning and the last 4 for afternoon", () => {
    expect(getHalfDayWindow("08:00", "17:00", "morning")).toEqual({
      startTime: "08:00",
      endTime: "12:00",
    });
    expect(getHalfDayWindow("08:00", "17:00", "afternoon")).toEqual({
      startTime: "13:00",
      endTime: "17:00",
    });
  });

  it("splits short shifts in half so the windows meet without overlapping", () => {
    expect(getHalfDayWindow("09:00", "15:00", "morning")).toEqual({
      startTime: "09:00",
      endTime: "12:00",
    });
    expect(getHalfDayWindow("09:00", "15:00", "afternoon")).toEqual({
      startTime: "12:00",
      endTime: "15:00",
    });
  });

  it("returns null for overnight or invalid shifts", () => {
    expect(getHalfDayWindow("22:00", "06:00", "morning")).toBeNull();
    expect(getHalfDayWindow("08:00", "08:00", "afternoon")).toBeNull();
    expect(getHalfDayWindow("bad", "17:00", "morning")).toBeNull();
  });
});

describe("getWindowHours", () => {
  it("returns the window length in hours", () => {
    expect(getWindowHours(getHalfDayWindow("08:00", "17:00", "morning"))).toBe(4);
    expect(getWindowHours(getHalfDayWindow("09:00", "15:00", "afternoon"))).toBe(3);
    expect(getWindowHours(null)).toBe(0);
  });
});

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const time = (h: number, m = 0) => new Date(Date.UTC(1970, 0, 1, h, m));

function target(overrides: Partial<LeaveConflictTarget> = {}): LeaveConflictTarget {
  return {
    start_date: day("2026-10-05"),
    end_date: day("2026-10-05"),
    leave_period: "full_day",
    leave_mode: "day",
    start_time: null,
    end_time: null,
    ...overrides,
  };
}

describe("periodsConflict — half-day with shift times", () => {
  it("uses the stored half-day window instead of the 08:00–12:00 default", () => {
    // morning 09:00–13:00 (shift 09:00–17:00, first 4 hours)
    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leavePeriod: "morning",
          startTime: "09:00",
          endTime: "13:00",
        },
        target({ leave_mode: "hour", start_time: time(12), end_time: time(14) }),
      ),
    ).toBe(true);

    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leavePeriod: "morning",
          startTime: "09:00",
          endTime: "13:00",
        },
        target({ leave_mode: "hour", start_time: time(13), end_time: time(14) }),
      ),
    ).toBe(false);
  });

  it("uses the stored times of an existing half-day leave (target)", () => {
    // existing afternoon 13:00–16:00 (short shift 08:00–16:00)
    const shortAfternoon = target({
      leave_period: "afternoon",
      start_time: time(13),
      end_time: time(16),
    });

    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leaveMode: "hour",
          startTime: "15:00",
          endTime: "17:00",
        },
        shortAfternoon,
      ),
    ).toBe(true);

    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leaveMode: "hour",
          startTime: "16:00",
          endTime: "17:00",
        },
        shortAfternoon,
      ),
    ).toBe(false);
  });

  it("falls back to the standard window for legacy half-day rows without times", () => {
    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leaveMode: "hour",
          startTime: "11:00",
          endTime: "12:00",
        },
        target({ leave_period: "morning" }),
      ),
    ).toBe(true);

    expect(
      periodsConflict(
        {
          startDate: "2026-10-05",
          endDate: "2026-10-05",
          leaveMode: "hour",
          startTime: "12:00",
          endTime: "13:00",
        },
        target({ leave_period: "morning" }),
      ),
    ).toBe(false);
  });
});

const LEAVE_TYPE = "11111111-1111-4111-8111-111111111111";
const LEAVE_CASE = "22222222-2222-4222-8222-222222222222";

function formValues(overrides: Record<string, unknown> = {}) {
  return {
    leaveTypeId: LEAVE_TYPE,
    leaveCaseId: LEAVE_CASE,
    startDate: "2026-12-01",
    endDate: "2026-12-01",
    reason: "ทดสอบ",
    leavePeriod: "full_day",
    leaveMode: "day",
    ...overrides,
  };
}

describe("leaveFormSchema — half-day window", () => {
  it("accepts a half-day with both times", () => {
    const result = leaveFormSchema.safeParse(
      formValues({ leavePeriod: "morning", startTime: "09:00", endTime: "13:00" }),
    );
    expect(result.success).toBe(true);
  });

  it("accepts legacy half-day rows without times", () => {
    const result = leaveFormSchema.safeParse(formValues({ leavePeriod: "afternoon" }));
    expect(result.success).toBe(true);
  });

  it("rejects a half-day with only one time", () => {
    const result = leaveFormSchema.safeParse(
      formValues({ leavePeriod: "morning", startTime: "09:00" }),
    );
    expect(result.success).toBe(false);
  });

  it("rejects a half-day whose end is not after start", () => {
    const result = leaveFormSchema.safeParse(
      formValues({ leavePeriod: "afternoon", startTime: "13:00", endTime: "13:00" }),
    );
    expect(result.success).toBe(false);
  });

  it("still requires times for hourly leave", () => {
    const result = leaveFormSchema.safeParse(
      formValues({ leaveMode: "hour", leavePeriod: "full_day" }),
    );
    expect(result.success).toBe(false);
  });
});
