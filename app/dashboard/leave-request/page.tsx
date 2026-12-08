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
import { currentSubmitTime } from "@/lib/core/utils";

import { LeaveForm } from "@/components/leave-request/LeaveForm";

import { leaveFormSchema, LeaveFormValues } from "@/lib/schemas";
import { useLeaveOptions } from "@/hooks/useLeaveOptions";
import { useShiftOptions } from "@/hooks/useShiftOptions";
import { WarningBanner, WarningBannerGroup } from "@/components/ui/warning-banner";
import { AppBreadcrumb } from "@/components/layout/AppBreadcrumb";
import { ResultErrorOverlay } from "@/components/leave-request/ResultErrorOverlay";
import { apiFetch } from "@/lib/core/api";

export type LeaveQuotaMap = Record<string, { usedDays: number; maxDays: number; remaining: number }>;

/** Server rounds total_days to 2dp — mirror it so the UI never promises more than the approve path allows. */
const round2 = (n: number) => Math.round(n * 100) / 100;

export default function LeaveRequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [submitError, setSubmitError] = useState("");
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);
  const [leaveQuota, setLeaveQuota] = useState<LeaveQuotaMap>({});
  const [unassignedLeaveTypeIds, setUnassignedLeaveTypeIds] = useState<string[]>([]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [holidayError, setHolidayError] = useState("");
  const [quotaError, setQuotaError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const { leaveTypeOptions, leaveCaseOptions, optionsLoading, optionsError } = useLeaveOptions();
  const { shiftOptions, shiftsLoading, shiftsError } = useShiftOptions();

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

  // Fetch leave quota
  useEffect(() => {
    let cancelled = false;

    async function loadQuota() {
      try {
        const result = await apiFetch<{
          data?: LeaveQuotaMap;
          meta?: { unassignedLeaveTypeIds?: string[] };
        }>("/api/leave-quota");
        if (cancelled) return;
        setLeaveQuota(result.data ?? {});
        setUnassignedLeaveTypeIds(result.meta?.unassignedLeaveTypeIds ?? []);
      } catch {
        if (!cancelled) setQuotaError("ไม่สามารถโหลดข้อมูลสิทธิ์วันลาได้");
      }
    }

    loadQuota();

    return () => {
      cancelled = true;
    };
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
  const leaveTypeId = useWatch({ control: form.control, name: "leaveTypeId" });
  const leavePeriod = useWatch({ control: form.control, name: "leavePeriod" });
  const leaveMode = useWatch({ control: form.control, name: "leaveMode" });
  const startTime = useWatch({ control: form.control, name: "startTime" });
  const endTime = useWatch({ control: form.control, name: "endTime" });

  const isHour = leaveMode === "hour";

  // แสดงเฉพาะประเภทการลาที่ผู้ใช้มีสิทธิ์ (มีโควตาของปีนี้ใน /api/leave-quota)
  // โดยคงประเภทที่กำลังเลือกอยู่ไว้ด้วย เผื่อกรณี prefill ตอนแก้ไขที่ยังไม่มีแถวโควตา
  const availableLeaveTypeOptions = useMemo(() => {
    const withQuota = leaveTypeOptions.filter((option) => leaveQuota[option.id] != null);
    if (leaveTypeId && !withQuota.some((option) => option.id === leaveTypeId)) {
      const current = leaveTypeOptions.find((option) => option.id === leaveTypeId);
      if (current) return [...withQuota, current];
    }
    return withQuota;
  }, [leaveTypeOptions, leaveQuota, leaveTypeId]);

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

  // Hourly leave: hours and converted day-equivalent (hours ÷ 8)
  const hoursValue = useMemo(() => {
    if (!isHour || !startTime || !endTime) return 0;
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) return 0;
    return (eh * 60 + em - (sh * 60 + sm)) / 60;
  }, [isHour, startTime, endTime]);

  const effectiveDays = isHour ? round2(hoursValue / 8) : dayCount;

  // Leave types with no quota row: the server applies the type default on
  // approval, so don't pretend the remaining balance is unlimited.
  const isLeaveTypeUnassigned =
    !!leaveTypeId && !leaveQuota[leaveTypeId] && unassignedLeaveTypeIds.includes(leaveTypeId);

  // Check if requested days exceed remaining quota
  const totalRemaining = leaveTypeId ? leaveQuota[leaveTypeId]?.remaining ?? Infinity : Infinity;
  const isQuotaExceeded =
    !isLeaveTypeUnassigned && effectiveDays > 0 && totalRemaining < Infinity && effectiveDays > totalRemaining;

  // Prefill when editing
  useEffect(() => {
    if (!searchParams) return;

    const edit = searchParams.get("edit");

    if (edit === "true") {
      const leaveTypeId = searchParams.get("leaveTypeId");
      const leaveCaseId = searchParams.get("leaveCaseId");
      const start = searchParams.get("start");
      const end = searchParams.get("end");
      const reason = searchParams.get("reason");

      if (leaveTypeId) form.setValue("leaveTypeId", leaveTypeId);
      if (leaveCaseId) form.setValue("leaveCaseId", leaveCaseId);
      if (start) form.setValue("startDate", start);
      if (end) form.setValue("endDate", end);
      if (reason) form.setValue("reason", reason);
      const period = searchParams.get("leavePeriod");
      if (period === "full_day" || period === "morning" || period === "afternoon")
        form.setValue("leavePeriod", period);
      const elMode = searchParams.get("leaveMode");
      if (elMode === "day" || elMode === "hour") form.setValue("leaveMode", elMode);
      const sTime = searchParams.get("startTime");
      if (sTime) form.setValue("startTime", sTime);
      const eTime = searchParams.get("endTime");
      if (eTime) form.setValue("endTime", eTime);
    }
  }, [searchParams, form]);

  // Submit form
  const handleSubmit = async (values: LeaveFormValues) => {
    setSubmitError("");

    const isHourSubmit = (values.leaveMode || "day") === "hour";
    const quota = leaveQuota[values.leaveTypeId];
    if (quota && effectiveDays > quota.remaining) {
      setSubmitError(
        isHourSubmit
          ? `เวลาที่ขอ (${hoursValue.toFixed(2)} ชม. / ${effectiveDays.toFixed(2)} วัน) เกินจำนวนวันที่เหลืออยู่ (${Number(quota.remaining).toFixed(2)} วัน) สำหรับประเภทการลานี้`
          : `วันลาที่ขอ (${Number(dayCount).toFixed(2)} วัน) เกินจำนวนวันที่เหลืออยู่ (${Number(quota.remaining).toFixed(2)} วัน) สำหรับประเภทการลานี้`
      );
      setShowErrorOverlay(true);
      return;
    }

    let leaveId: string;
    try {
      const json = await apiFetch<{ data: { leave_id: string } }>("/api/leaves", {
        method: "POST",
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
      leaveId = json.data.leave_id;
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit leave request. Please try again.",
      );
      setShowErrorOverlay(true);
      return;
    }

    const submittedAt = currentSubmitTime();
    setIsSuccess(true);
    router.replace(
      `/dashboard/leave-request/success?leaveId=${encodeURIComponent(leaveId)}&submittedAt=${encodeURIComponent(submittedAt)}`,
    );
  };

  return (
    <div className="min-h-screen bg-[#f8f9ff] flex flex-col font-sans">
      {(form.formState.isSubmitting || isSuccess) && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#f8f9ff]/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 animate-spin text-[#100d41]" />
            <p className="font-bold text-[#100d41]">กำลังส่งคำขอ...</p>
          </div>
        </div>
      )}
      <ResultErrorOverlay
        open={showErrorOverlay}
        title="ยื่นคำขอลาไม่สำเร็จ"
        message={submitError}
        onClose={() => setShowErrorOverlay(false)}
      />
      <main className="flex-grow p-4 md:p-8 max-w-4xl mx-auto w-full">
        <AppBreadcrumb
          items={[{ label: "Home", href: "/dashboard" }, { label: "Leave Request" }]}
          className="mb-4"
        />

        <Card className="p-0 overflow-hidden border-none shadow-xl rounded-xl">
          <CardHeader className="bg-[#100d41] text-white px-6 py-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-3">
                <CalendarDays className="w-6 h-6" />
                <CardTitle className="text-xl font-medium tracking-wide">
                  ยื่นใบลา
                </CardTitle>
              </div>
              <div className="">
                <Button
                  variant="ghost"
                  className="flex items-center gap-2 text-white hover:text-[#100d41] h-11 rounded-lg bg-white/15 hover:bg-white/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => router.back()}
                  disabled={form.formState.isSubmitting}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">ย้อนกลับ</span>
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="relative p-6 md:p-10 bg-white min-h-[600px]">
            {/* Background Decorative Hexagons */}
            <div
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden pointer-events-none"
            >
              <div className="absolute -top-20 -right-20 opacity-[0.08] text-[#100d41] rotate-12">
                <svg
                  fill="currentColor"
                  height="400"
                  viewBox="0 0 100 100"
                  width="400"
                >
                  <path d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"></path>
                </svg>
              </div>

              <div className="absolute top-1/2 -left-32 opacity-[0.05] text-[#100d41] -translate-y-1/2 -rotate-12">
                <svg
                  fill="currentColor"
                  height="500"
                  viewBox="0 0 100 100"
                  width="500"
                >
                  <path d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"></path>
                </svg>
              </div>

              <div className="absolute -bottom-24 -right-24 opacity-[0.06] text-[#100d41] rotate-45">
                <svg
                  fill="currentColor"
                  height="350"
                  viewBox="0 0 100 100"
                  width="350"
                >
                  <path d="M50 0 L93.3 25 L93.3 75 L50 100 L6.7 75 L6.7 25 Z"></path>
                </svg>
              </div>
            </div>

            {optionsError && (
              <p className="relative z-10 mb-6 text-sm font-medium text-red-600">
                {optionsError}
              </p>
            )}

            {(holidayError || quotaError || shiftsError) && (
              <WarningBannerGroup>
                <WarningBanner message={holidayError} />
                <WarningBanner message={quotaError} />
                <WarningBanner message={shiftsError} />
              </WarningBannerGroup>
            )}

            <LeaveForm
              form={form}
              leaveTypeOptions={availableLeaveTypeOptions}
              leaveCaseOptions={leaveCaseOptions}
              leaveQuota={leaveQuota}
              isQuotaExceeded={isQuotaExceeded}
              unassignedLeaveTypeIds={unassignedLeaveTypeIds}
              optionsLoading={optionsLoading}
              shiftOptions={shiftOptions}
              shiftsLoading={shiftsLoading}
              dayCount={effectiveDays}
              onSubmit={handleSubmit}
              holidays={holidays}
            />
          </CardContent>

          <CardFooter className="bg-slate-50 px-6 py-6 border-t border-gray-100 flex flex-col md:flex-row justify-end gap-4">
            <Button
              variant="outline"
              className="w-full md:w-auto px-10 h-12 border-gray-300 text-slate-600 hover:bg-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => router.back()}
              disabled={form.formState.isSubmitting}
            >
              ยกเลิก
            </Button>

            <LoadingButton
              type="submit"
              form="leave-request-form"
              disabled={form.formState.isSubmitting || isQuotaExceeded}
              isLoading={form.formState.isSubmitting}
              loadingText="กำลังส่งคำขอ..."
              className="w-full md:w-auto px-10 h-12 bg-[#100d41] text-white hover:bg-[#1a1752] font-semibold shadow-lg shadow-[#100d41]/20 transition-all active:scale-95"
            >
              ส่งคำขอลา
            </LoadingButton>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
