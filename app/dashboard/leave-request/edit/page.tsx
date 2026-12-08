"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { LoadingButton } from "@/components/ui/loading-button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";

import { ArrowLeft, CalendarDays, Loader2 } from "lucide-react";

import { leaveFormSchema, LeaveFormValues } from "@/lib/schemas";
import { LeaveForm } from "@/components/leave-request/LeaveForm";
import { currentSubmitTime, dateOnly } from "@/lib/core/utils";
import { useLeaveOptions } from "@/hooks/useLeaveOptions";
import { useShiftOptions } from "@/hooks/useShiftOptions";
import { WarningBanner } from "@/components/ui/warning-banner";
import { AppBreadcrumb } from "@/components/layout/AppBreadcrumb";
import { ResultErrorOverlay } from "@/components/leave-request/ResultErrorOverlay";
import { apiFetch } from "@/lib/core/api";
import type { LeaveDetailResponse } from "@/lib/services/leaveService";

export default function EditLeavePage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [isSuccess, setIsSuccess] = useState(false);
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);
  const [submitTime, setSubmitTime] = useState("");
  const [leaveId, setLeaveId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(true);
  const [detailError, setDetailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdAt, setCreatedAt] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [holidays, setHolidays] = useState<string[]>([]);
  const [holidayError, setHolidayError] = useState("");

  const { leaveTypeOptions, leaveCaseOptions, optionsLoading, optionsError } = useLeaveOptions();
  const { shiftOptions, shiftsLoading } = useShiftOptions();

  // React Hook Form
  const form = useForm<LeaveFormValues>({
    resolver: zodResolver(leaveFormSchema),
    defaultValues: {
      leaveTypeId: "",
      leaveCaseId: "",
      startDate: "",
      endDate: "",
      reason: "",
      leavePeriod: "full_day",
      leaveMode: "day",
    },
  });

  // Load leave detail on mount
  useEffect(() => {
    let cancelled = false;

    async function loadDetail() {
      const id = searchParams?.get("leaveId") ?? null;

      if (!id) {
        if (!cancelled) {
          setDetailError("ไม่พบรหัสคำขอลา");
          setDetailLoading(false);
        }
        return;
      }

      setLeaveId(id);
      setDetailLoading(true);
      setDetailError("");

      try {
        const json = await apiFetch<{ data: LeaveDetailResponse }>(`/api/leaves/detail?leaveId=${encodeURIComponent(id)}`);

        const detail = json.data;

        if (!cancelled && detail) {
          if (!detail.canEdit) {
            setDetailError("คำขอนี้อยู่ระหว่างการอนุมัติแล้ว ไม่สามารถแก้ไขได้");
            setDetailLoading(false);
            return;
          }
          setCreatedAt(detail.createdAt ?? "");
          form.reset({
            leaveTypeId: detail.leaveTypeId ?? "",
            leaveCaseId: detail.leaveCaseId ?? "",
            startDate: dateOnly(detail.startDate),
            endDate: dateOnly(detail.endDate),
            reason: detail.reason ?? "",
            leavePeriod: (detail.leavePeriod ?? "full_day") as "full_day" | "morning" | "afternoon",
            leaveMode: (detail.leaveMode ?? "day") as "day" | "hour",
            startTime: detail.startTime ?? undefined,
            endTime: detail.endTime ?? undefined,
            shiftStartTime: detail.shiftStartTime ?? undefined,
            shiftEndTime: detail.shiftEndTime ?? undefined,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setDetailError(
            err instanceof Error ? err.message : "Failed to fetch leave detail",
          );
        }
      } finally {
        if (!cancelled) {
          setDetailLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      cancelled = true;
    };
    // Prefill runs once on mount; re-running on `form`/`searchParams` identity
    // changes would overwrite edits the user has already made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch holidays
  useEffect(() => {
    apiFetch<{ data?: Array<{ holidayDate: string }> }>("/api/holidays")
      .then((json) => setHolidays((json.data ?? []).map((h) => h.holidayDate)))
      .catch(() => setHolidayError("ไม่สามารถโหลดข้อมูลวันหยุดได้ — วันหยุดอาจไม่ถูกบล็อก"));
  }, []);

  // Watch form values
  const startDate = useWatch({ control: form.control, name: "startDate" });
  const endDate = useWatch({ control: form.control, name: "endDate" });
  const leavePeriod = useWatch({ control: form.control, name: "leavePeriod" });
  const leaveMode = useWatch({ control: form.control, name: "leaveMode" });
  const startTime = useWatch({ control: form.control, name: "startTime" });
  const endTime = useWatch({ control: form.control, name: "endTime" });

  const isHour = leaveMode === "hour";

  // Calculate leave days (exclude Sundays and holidays)
  const dayCount = useMemo(() => {
    if (!startDate || !endDate) return 0;
    let count = 0;
    const start = new Date(Number(startDate.slice(0,4)), Number(startDate.slice(5,7)) - 1, Number(startDate.slice(8,10)));
    const end = new Date(Number(endDate.slice(0,4)), Number(endDate.slice(5,7)) - 1, Number(endDate.slice(8,10)));
    const cur = new Date(start);
    while (cur <= end) {
      const ds = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
      if (cur.getDay() !== 0 && !holidays.includes(ds)) {
        count++;
      }
      cur.setDate(cur.getDate() + 1);
    }
    if (!isHour && leavePeriod && leavePeriod !== "full_day") return count / 2;
    return count;
  }, [startDate, endDate, leavePeriod, holidays, isHour]);

  const hoursValue = useMemo(() => {
    if (!isHour || !startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) return 0;
    return (eh * 60 + em - (sh * 60 + sm)) / 60;
  }, [isHour, startTime, endTime]);

  // Server rounds total_days to 2dp — mirror it so quota checks match the approve path.
  const effectiveDays = isHour ? Math.round((hoursValue / 8) * 100) / 100 : dayCount;

  // Submit
  const handleSubmit = async (values: LeaveFormValues) => {
    if (!leaveId) return;

    setSubmitError("");
    setSubmitting(true);

    setSubmitTime(currentSubmitTime());

    try {
      await apiFetch(`/api/leaves/${leaveId}`, {
        method: "PATCH",
        body: JSON.stringify({
          leaveTypeId: values.leaveTypeId,
          leaveCaseId: values.leaveCaseId,
          startDate: values.startDate,
          endDate: values.endDate,
          reason: values.reason,
          totalDays: dayCount,
          leavePeriod: values.leavePeriod,
          leaveMode: values.leaveMode,
          startTime: values.startTime,
          endTime: values.endTime,
          shiftStartTime: values.shiftStartTime,
          shiftEndTime: values.shiftEndTime,
        }),
      });

      setIsSuccess(true);
      router.replace(
        `/dashboard/leave-request/success?mode=edit&submittedAt=${encodeURIComponent(submitTime)}&leaveId=${encodeURIComponent(leaveId)}`,
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to update leave request",
      );
      setShowErrorOverlay(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (detailLoading) {
    return (
      <div className="min-h-screen bg-[#f8f9ff] flex flex-col font-sans">
        <main className="flex-grow p-4 md:p-8 max-w-4xl mx-auto w-full">
          <AppBreadcrumb
            items={[
              { label: "Home", href: "/dashboard" },
              { label: "Leave Request", href: "/dashboard/leave-request" },
              { label: "Edit" },
            ]}
            className="mb-4"
          />
          <div className="min-h-[480px] flex items-center justify-center">
            <p className="text-slate-500">กำลังโหลดข้อมูล...</p>
          </div>
        </main>
      </div>
    );
  }

  if (detailError || !leaveId) {
    return (
      <div className="min-h-screen bg-[#f8f9ff] flex flex-col font-sans">
        <main className="flex-grow p-4 md:p-8 max-w-4xl mx-auto w-full">
          <div className="min-h-[480px] flex flex-col items-center justify-center gap-4">
            <p className="text-red-500">{detailError ?? "ไม่พบข้อมูล"}</p>
            <Button variant="outline" onClick={() => router.push("/dashboard/leave-history")}>
              กลับไปหน้าประวัติ
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f9ff] flex flex-col font-sans">
      {(submitting || isSuccess) && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#f8f9ff]/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-[#100d41]" />
            <p className="font-bold text-[#100d41]">กำลังบันทึก...</p>
          </div>
        </div>
      )}
      <ResultErrorOverlay
        open={showErrorOverlay}
        title="แก้ไขคำขอลาไม่สำเร็จ"
        message={submitError}
        onClose={() => setShowErrorOverlay(false)}
      />
      <main className="flex-grow p-4 md:p-8 max-w-4xl mx-auto w-full">
        <AppBreadcrumb
          items={[
            { label: "Home", href: "/dashboard" },
            { label: "Leave Request", href: "/dashboard/leave-request" },
            { label: "Edit" },
          ]}
          className="mb-6"
        />

        <Card className="p-0 overflow-hidden border-none shadow-xl rounded-xl">
          <CardHeader className="bg-[#100d41] text-white px-6 py-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-3">
                <CalendarDays className="w-6 h-6" />
                <CardTitle className="text-xl font-medium tracking-wide">
                  แก้ไขคำขอ
                </CardTitle>
              </div>
              <div className="">
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 text-white hover:text-[#100d41] h-11 rounded-lg bg-white/15 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => router.push("/dashboard/leave-history")}
                  disabled={submitting}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">ย้อนกลับ</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="relative p-6 md:p-10 bg-white min-h-[480px]">
            {optionsError && (
              <p className="mb-6 text-sm font-medium text-red-600">
                {optionsError}
              </p>
            )}

            {holidayError && (
              <WarningBanner message={holidayError} className="mb-4" />
            )}

            <LeaveForm
              form={form}
              leaveTypeOptions={leaveTypeOptions}
              leaveCaseOptions={leaveCaseOptions}
              optionsLoading={optionsLoading}
              shiftOptions={shiftOptions}
              shiftsLoading={shiftsLoading}
              dayCount={effectiveDays}
              onSubmit={handleSubmit}
              createdAt={createdAt}
              holidays={holidays}
            />
          </CardContent>

          <CardFooter className="bg-slate-50 px-6 py-6 border-t border-gray-100 flex flex-col md:flex-row justify-end gap-4">
            <Button
              variant="outline"
              className="w-full md:w-auto px-10 h-12 border-gray-300 text-slate-600 hover:bg-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => router.push("/dashboard/leave-history")}
              disabled={submitting}
            >
              ยกเลิก
            </Button>

            <LoadingButton
              type="submit"
              form="leave-request-form"
              className="w-full md:w-auto px-10 h-12 bg-[#100d41] text-white hover:bg-[#1a1752] font-semibold shadow-lg shadow-[#100d41]/20 transition-all active:scale-95"
              disabled={submitting}
              isLoading={submitting}
              loadingText="กำลังบันทึก..."
            >
              บันทึกการแก้ไข
            </LoadingButton>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}