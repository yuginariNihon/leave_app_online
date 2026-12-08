"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Save, Loader2 } from "lucide-react";
import { createShiftSchema } from "@/lib/schemas";
import type { CreateShiftValues, UpdateShiftValues } from "@/lib/schemas";

interface ShiftFormProps {
  mode: "create" | "edit";
  defaultValues?: {
    shiftCode?: string;
    shiftName: string;
    startTime: string;
    endTime: string;
  };
  isSubmitting: boolean;
  isSuccess: boolean;
  submitError: string;
  onSubmit: (values: CreateShiftValues | UpdateShiftValues) => void;
  onCancel: () => void;
}

const INPUT_CLASS =
  "w-full px-4 py-3 rounded-xl border border-[#c6c6cd] bg-white text-base transition-all outline-none focus:border-[#2563EB] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]";

export function ShiftForm({
  mode,
  defaultValues,
  isSubmitting,
  isSuccess,
  submitError,
  onSubmit,
  onCancel,
}: ShiftFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors: errs },
  } = useForm<CreateShiftValues>({
    resolver: zodResolver(createShiftSchema),
    defaultValues:
      defaultValues ?? { shiftName: "", startTime: "08:00", endTime: "17:00" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-8">
        {mode === "edit" && defaultValues?.shiftCode && (
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-[#45464d] tracking-wide">
              รหัส
            </label>
            <input
              value={defaultValues.shiftCode}
              disabled
              className="w-full px-4 py-3 rounded-xl border border-[#c6c6cd] bg-gray-100 text-base text-gray-500"
            />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#45464d] tracking-wide flex items-center gap-1">
            ชื่อกะ
            <span className="text-[#ba1a1a] text-xs">*</span>
          </label>
          <input
            {...register("shiftName")}
            className={INPUT_CLASS}
            placeholder="เช่น กะเช้า, กะปกติ"
          />
          {errs.shiftName && (
            <p className="text-sm text-red-500">{errs.shiftName.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#45464d] tracking-wide flex items-center gap-1">
            เวลาเริ่มต้น
            <span className="text-[#ba1a1a] text-xs">*</span>
          </label>
          <input
            type="time"
            step={60}
            {...register("startTime")}
            className={INPUT_CLASS}
          />
          {errs.startTime && (
            <p className="text-sm text-red-500">{errs.startTime.message}</p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-sm font-semibold text-[#45464d] tracking-wide flex items-center gap-1">
            เวลาสิ้นสุด
            <span className="text-[#ba1a1a] text-xs">*</span>
          </label>
          <input
            type="time"
            step={60}
            {...register("endTime")}
            className={INPUT_CLASS}
          />
          {errs.endTime && (
            <p className="text-sm text-red-500">{errs.endTime.message}</p>
          )}
          <p className="text-xs text-slate-500">
            เวลาสิ้นสุดต้องหลังเวลาเริ่มต้น (ยังไม่รองรับกะข้ามคืน)
          </p>
        </div>
      </div>

      {submitError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {submitError}
        </div>
      )}

      <div className="flex justify-end items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          className="text-[#45464d] hover:text-[#0F172A] font-semibold rounded-xl h-11 min-w-[140px] border border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={onCancel}
          disabled={isSubmitting || isSuccess}
        >
          ยกเลิก
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || isSuccess}
          className="bg-[#1a1a40] hover:bg-[#2a2a5a] text-white font-semibold rounded-xl h-11 min-w-[140px]"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <Save className="w-4 h-4 mr-2" />
          )}
          {isSubmitting ? "กำลังบันทึก..." : isSuccess ? "บันทึกสำเร็จ" : "บันทึก"}
        </Button>
      </div>
    </form>
  );
}
