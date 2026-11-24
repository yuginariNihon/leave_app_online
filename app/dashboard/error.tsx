"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Error boundary ของ `/dashboard/*`
 *
 * Next จะส่ง `digest` มาใน production (stack ถูกซ่อนจาก client)
 * แสดงเป็น "รหัสอ้างอิง" ให้ผู้ใช้แจ้งทีมเทคนิคได้ — ไม่ log ฝั่ง client
 */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#f8f9ff] px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-500">
          <AlertTriangle className="size-7" />
        </div>

        <h1 className="mt-5 text-lg font-bold text-[#0F172A]">เกิดข้อผิดพลาด</h1>
        <p className="mt-2 text-sm text-slate-500">
          ไม่สามารถแสดงข้อมูลหน้านี้ได้ กรุณาลองใหม่อีกครั้ง
        </p>
        {error.digest ? (
          <p className="mt-2 text-xs text-slate-400">รหัสอ้างอิง: {error.digest}</p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button
            onClick={reset}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#100d41] px-6 font-semibold text-white hover:bg-[#1a1752]"
          >
            <RotateCcw className="size-4" />
            ลองใหม่
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard")}
            className="h-11 rounded-lg px-6 font-semibold"
          >
            กลับหน้าหลัก
          </Button>
        </div>
      </div>
    </div>
  );
}
