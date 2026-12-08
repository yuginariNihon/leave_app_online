"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { apiFetch } from "@/lib/core/api";
import type { ShiftListItem } from "@/lib/services/leaveService";
import { toast } from "sonner";
import {
  ActiveStatusBadge,
  EntityRowActions,
  MasterDataListPage,
  type MasterDataColumn,
} from "@/components/shared/MasterDataListPage";

export default function ShiftsPage() {
  const router = useRouter();
  const [fetchKey, setFetchKey] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<ShiftListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [togglingIds, setTogglingIds] = useState<string[]>([]);

  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setFetchKey((k) => k + 1);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      setError("");
      try {
        const json = await apiFetch<{ data: ShiftListItem[] }>("/api/hr/shifts");
        if (!cancelled) setData(json.data);
      } catch {
        if (!cancelled) setError("ไม่สามารถโหลดข้อมูลกะได้");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => { cancelled = true; };
  }, [fetchKey]);

  const filtered = data.filter(
    (shift) =>
      shift.shiftName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      shift.shiftCode.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handleToggleActive = async (id: string, currentActive: boolean) => {
    setTogglingIds((prev) => [...prev, id]);
    try {
      await apiFetch(`/api/hr/shifts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !currentActive }),
      });
      setData((prev) =>
        prev.map((shift) => (shift.shiftId === id ? { ...shift, isActive: !currentActive } : shift)),
      );
      toast.success(!currentActive ? "เปิดใช้งานกะเรียบร้อย" : "ปิดใช้งานกะเรียบร้อย");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setTogglingIds((prev) => prev.filter((tid) => tid !== id));
    }
  };

  const columns: MasterDataColumn<ShiftListItem>[] = [
    {
      key: "code",
      header: "รหัส",
      className: "font-semibold text-[#070235]",
      cell: (shift) => shift.shiftCode,
    },
    { key: "name", header: "ชื่อกะ", className: "font-medium", cell: (shift) => shift.shiftName },
    {
      key: "time",
      header: "ช่วงเวลา",
      cell: (shift) => (
        <span className="inline-flex items-center gap-2 font-medium text-[#070235]">
          <Clock className="w-[16px] h-[16px] text-[#787680]" />
          {shift.startTime}–{shift.endTime}
        </span>
      ),
    },
    { key: "status", header: "สถานะ", cell: (shift) => <ActiveStatusBadge isActive={shift.isActive} /> },
  ];

  return (
    <MasterDataListPage
      breadcrumb={[{ label: "Home", href: "/dashboard" }, { label: "HR" }, { label: "จัดการกะ" }]}
      title="จัดการกะ"
      subtitle="Manage work shifts used to prefill leave request times."
      searchPlaceholder="ค้นหาชื่อหรือรหัส..."
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      addLabel="Add Shift"
      onAdd={() => router.push("/dashboard/hr/shifts/add")}
      data={filtered}
      loading={loading}
      error={error}
      emptyMessage="ไม่พบข้อมูลกะ"
      countText={(count) => `Showing ${count} shifts`}
      columns={columns}
      rowKey={(shift) => shift.shiftId}
      renderActions={(shift) => (
        <EntityRowActions
          isActive={shift.isActive}
          toggling={togglingIds.includes(shift.shiftId)}
          onEdit={() => router.push(`/dashboard/hr/shifts/edit?shiftId=${shift.shiftId}`)}
          onToggle={() => handleToggleActive(shift.shiftId, shift.isActive)}
        />
      )}
    />
  );
}
