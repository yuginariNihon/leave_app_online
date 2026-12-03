import type { Metadata } from "next";
import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "ไม่พบหน้านี้ | Leave Online System",
};

/** 404 ของทั้งเว็บ (route ที่ไม่ตรงกับหน้าไหนเลย) */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#f8f9ff] px-4 text-center font-sans">
      <div className="flex size-16 items-center justify-center rounded-2xl bg-white text-[#100d41] shadow-sm ring-1 ring-slate-200">
        <FileQuestion className="size-8" />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold tracking-[0.2em] text-slate-400">404</p>
        <h1 className="text-2xl font-bold text-[#0F172A]">ไม่พบหน้าที่ต้องการ</h1>
        <p className="text-sm text-slate-500">ลิงก์อาจถูกเปลี่ยน หรือหน้านี้ถูกลบไปแล้ว</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          asChild
          className="h-11 rounded-lg bg-[#100d41] px-6 font-semibold text-white hover:bg-[#1a1752]"
        >
          <Link href="/dashboard">กลับหน้าหลัก</Link>
        </Button>
        <Button asChild variant="outline" className="h-11 rounded-lg px-6 font-semibold">
          <Link href="/login">เข้าสู่ระบบ</Link>
        </Button>
      </div>
    </div>
  );
}
