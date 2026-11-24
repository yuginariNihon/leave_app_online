"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { compareHref } from "@/lib/core/url";

type ProgressCtx = { start: () => void; finish: () => void };
const Ctx = createContext<ProgressCtx>({ start: () => {}, finish: () => {} });

/** เริ่มที่ 15% แล้วไล่เข้าใกล้ 90% — ไม่ถึง 100 จนกว่าจะได้สัญญาณ finish */
const PROGRESS_START = 15;
const PROGRESS_CAP = 90;
const PROGRESS_TICK_MS = 200;
/** รอ 200ms ก่อนโชว์ — navigation ที่เร็วจะได้ไม่กระพริบ */
const SHOW_DELAY_MS = 200;
/** โชว์ 100% ค้างไว้ 250ms แล้วค่อยซ่อน */
const HIDE_DELAY_MS = 250;
/**
 * กันแถบค้าง: `finish()` ปกติถูกเรียกเมื่อ pathname เปลี่ยนเท่านั้น
 * ถ้า navigation ล้มเหลว/ถูกยกเลิก จะไม่มีใครเรียก finish → แถบค้างที่ 90% ตลอดไป
 */
const SAFETY_TIMEOUT_MS = 15_000;

export function useProgress() {
  return useContext(Ctx);
}

export function useProgressRouter() {
  const router = useRouter();
  const { start } = useProgress();

  return useMemo(() => {
    const navigate = (href: string, run: (href: string) => void) => {
      // เรียกจาก event handler เท่านั้น จึงอ่าน window ได้ตรง ๆ
      const relation = compareHref(window.location.href, href);

      // URL เดิมเป๊ะ (กดเมนูหน้าที่เปิดอยู่ซ้ำ) → ไม่มีอะไรเปลี่ยน ไม่ต้อง start
      if (relation === "same") return;

      // เปลี่ยนแค่ query: pathname คงเดิม → start แล้วจะไม่มี finish (แถบค้าง 90%)
      if (relation === "different") start();

      run(href);
    };

    return {
      ...router,
      push: (href: string) => navigate(href, (h) => router.push(h)),
      replace: (href: string) => navigate(href, (h) => router.replace(h)),
    };
  }, [router, start]);
}

function TopProgressBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const inc = useRef<number | null>(null);
  const hide = useRef<number | null>(null);
  const showTimer = useRef<number | null>(null);
  const safety = useRef<number | null>(null);
  const prev = useRef(pathname);

  /** ล้าง timer ที่เกี่ยวกับรอบการโหลด (ไม่รวม hide ที่ตั้งใจให้ทำงานหลัง finish) */
  const stopTimers = useCallback(() => {
    if (inc.current !== null) {
      window.clearInterval(inc.current);
      inc.current = null;
    }
    if (showTimer.current !== null) {
      window.clearTimeout(showTimer.current);
      showTimer.current = null;
    }
    if (safety.current !== null) {
      window.clearTimeout(safety.current);
      safety.current = null;
    }
  }, []);

  const finish = useCallback(() => {
    stopTimers();
    setProgress(100);
    if (hide.current !== null) window.clearTimeout(hide.current);
    hide.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
      hide.current = null;
    }, HIDE_DELAY_MS);
  }, [stopTimers]);

  const start = useCallback(() => {
    if (hide.current !== null) {
      window.clearTimeout(hide.current);
      hide.current = null;
    }
    stopTimers();
    setProgress(PROGRESS_START);
    inc.current = window.setInterval(() => {
      setProgress((p) => (p >= PROGRESS_CAP ? p : p + (PROGRESS_CAP - p) * 0.1));
    }, PROGRESS_TICK_MS);
    showTimer.current = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    safety.current = window.setTimeout(finish, SAFETY_TIMEOUT_MS);
  }, [finish, stopTimers]);

  useEffect(() => {
    const onStart = () => start();
    const onFinish = () => finish();
    window.addEventListener("app:progress-start", onStart);
    window.addEventListener("app:progress-finish", onFinish);
    return () => {
      window.removeEventListener("app:progress-start", onStart);
      window.removeEventListener("app:progress-finish", onFinish);
    };
  }, [start, finish]);

  useEffect(() => {
    if (prev.current !== pathname) {
      prev.current = pathname;
      finish();
    }
  }, [pathname, finish]);

  // unmount แล้วอย่าเหลือ timer วิ่งค้าง
  useEffect(() => {
    return () => {
      stopTimers();
      if (hide.current !== null) window.clearTimeout(hide.current);
    };
  }, [stopTimers]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
      style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms ease" }}
    >
      <div
        className="h-full bg-[#0051d5] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const start = useCallback(() => {
    window.dispatchEvent(new Event("app:progress-start"));
  }, []);

  const finish = useCallback(() => {
    window.dispatchEvent(new Event("app:progress-finish"));
  }, []);

  const value = useMemo(() => ({ start, finish }), [start, finish]);

  return (
    <Ctx.Provider value={value}>
      <TopProgressBar />
      {children}
    </Ctx.Provider>
  );
}
