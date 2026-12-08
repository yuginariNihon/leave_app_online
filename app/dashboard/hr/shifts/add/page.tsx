"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Clock } from "lucide-react";
import { ShiftForm } from "@/components/hr/shifts/ShiftForm";
import type { CreateShiftValues, UpdateShiftValues } from "@/lib/schemas";
import { EntityFormPage } from "@/components/shared/EntityFormPage";
import { apiFetch } from "@/lib/core/api";

export default function AddShiftPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const onSubmit = async (values: CreateShiftValues | UpdateShiftValues) => {
    setSubmitting(true);
    setSubmitError("");

    try {
      await apiFetch("/api/hr/shifts", {
        method: "POST",
        body: JSON.stringify(values),
      });

      setSuccess(true);
      toast.success("เพิ่มกะเรียบร้อยแล้ว");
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
        { label: "เพิ่มกะ" },
      ]}
      title="เพิ่มกะ"
      icon={Clock}
      isSubmitting={submitting}
      onBack={() => router.back()}
    >
      <ShiftForm
        mode="create"
        isSubmitting={submitting}
        isSuccess={success}
        submitError={submitError}
        onSubmit={onSubmit}
        onCancel={() => router.back()}
      />
    </EntityFormPage>
  );
}
