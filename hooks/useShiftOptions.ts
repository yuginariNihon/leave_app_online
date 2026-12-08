"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/core/api";
import type { ShiftOption } from "@/lib/schemas";

type UseShiftOptionsResult = {
  shiftOptions: ShiftOption[];
  shiftsLoading: boolean;
  shiftsError: string;
};

/** โหลดกะที่เปิดใช้งานสำหรับ dropdown ในฟอร์มลา */
export function useShiftOptions(enabled = true): UseShiftOptionsResult {
  const [shiftOptions, setShiftOptions] = useState<ShiftOption[]>([]);
  const [shiftsLoading, setShiftsLoading] = useState(true);
  const [shiftsError, setShiftsError] = useState("");

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function load() {
      setShiftsLoading(true);
      setShiftsError("");

      try {
        const result = await apiFetch<{ data?: ShiftOption[] }>("/api/shifts");
        if (!cancelled) {
          // เรียงตามเวลาเข้ากะจากน้อยไปมาก (HH:mm เทียบแบบ string ได้)
          setShiftOptions(
            [...(result.data ?? [])].sort((a, b) =>
              a.startTime.localeCompare(b.startTime),
            ),
          );
        }
      } catch (err) {
        if (!cancelled) {
          setShiftsError(
            err instanceof Error ? err.message : "Failed to load shifts.",
          );
        }
      } finally {
        if (!cancelled) {
          setShiftsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return { shiftOptions, shiftsLoading, shiftsError };
}
