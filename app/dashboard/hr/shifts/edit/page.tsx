"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { ShiftForm } from "@/components/hr/shifts/ShiftForm";
import type { CreateShiftValues, UpdateShiftValues } from "@/lib/schemas";
import { EntityFormPage } from "@/components/shared/EntityFormPage";
import { apiFetch } from "@/lib/core/api";

type ShiftDetail = {
  shiftCode: string;
  shiftName: string;
  startTime: string;
  endTime: string;
};

export default function EditShiftPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shiftId = searchParams.get("shiftId");

  const [loading, setLoading] = useState(true);
  const [defaultValues, setDefaultValues] = useState<ShiftDetail | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    if (!shiftId) return;
    async function load() {
      try {
        const json = await apiFetch<{ data: ShiftDetail }>(`/api/hr/shifts/${shiftId}`);
        setDefaultValues({
          shiftCode: json.data.shiftCode,
          shiftName: json.data.shiftName,
          startTime: json.data.startTime,
          endTime: json.data.endTime,
        });
      } catch {
        toast.error("ไม่สามารถโหลดข้อมูลกะได้");
        router.push("/dashboard/hr/shifts");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [shiftId, router]);

  const onSubmit = async (values: CreateShiftValues | UpdateShiftValues) => {
    if (!shiftId) return;
    setSubmitting(true);
    setSubmitError("");

    try {
      await apiFetch(`/api/hr/shifts/${shiftId}`, {
        method: "PUT",
        body: JSON.stringify(values),
      });

      setSuccess(true);
      toast.success("แก้ไขกะเรียบร้อยแล้ว");
      setTimeout(() => router.push("/dashboard/hr/shifts"), 1500);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <EntityFormPage
      breadcrumb={[
        { label: "Home", href: "/dashboard" },
        { label: "HR", href: "/dashboard/hr" },
        { label: "จัดการกะ", href: "/dashboard/hr/shifts" },
        { label: "แก้ไขกะ" },
      ]}
      title="แก้ไขกะ"
      icon={Clock}
      loading={loading}
      isSubmitting={submitting}
      onBack={() => router.back()}
    >
      <ShiftForm
        mode="edit"
        defaultValues={defaultValues}
        isSubmitting={submitting}
        isSuccess={success}
        submitError={submitError}
        onSubmit={onSubmit}
        onCancel={() => router.back()}
      />
    </EntityFormPage>
  );
}
