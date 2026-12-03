import { Prisma } from "@/lib/generated/prisma/client";

<<<<<<< HEAD
/**
 * รูปแบบเลขที่ใบลาของระบบ: `NFT-L-` + ลำดับ 5 หลัก (เช่น `NFT-L-00001`)
 *
 * รูปแบบนี้ **ไม่มีปี** อยู่ในเลข ดังนั้นตัวนับต้องเป็นลำดับรวมทั้งระบบ
 * (ไม่รีเซ็ตตามปี) ไม่งั้นปีถัดไปจะสร้างเลขซ้ำกับปีก่อนและชน unique constraint
 * ของ `DataLeave.leave_no`
 */
const LEAVE_NO_PREFIX = "NFT-L-";
const LEAVE_NO_DIGITS = 5;

/**
 * คีย์ของแถวตัวนับใน `LeaveCounter`
 *
 * ตารางเดิมใช้ `year` เป็น primary key และเพิ่มทีละปี — เราใช้ค่า sentinel `0`
 * เป็นตัวนับรวมเพียงแถวเดียว โดยไม่ต้องแก้ schema (ห้ามแตะ schema.prisma)
 */
const GLOBAL_COUNTER_KEY = 0;

export function formatLeaveNo(seq: number): string {
  return `${LEAVE_NO_PREFIX}${String(seq).padStart(LEAVE_NO_DIGITS, "0")}`;
=======
export function formatLeaveNo(year: number, seq: number): string {
  const s = seq.toString().padStart(4, "0");
  return `${year}-${s}`;
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94
}

export async function allocateLeaveNo(
  tx: Prisma.TransactionClient,
<<<<<<< HEAD
): Promise<string> {
  try {
    const updated = await tx.leaveCounter.upsert({
      where: { year: GLOBAL_COUNTER_KEY },
      update: { last_value: { increment: 1 } },
      create: { year: GLOBAL_COUNTER_KEY, last_value: 1 },
      select: { last_value: true },
    });
    return formatLeaveNo(updated.last_value);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const updated = await tx.leaveCounter.update({
        where: { year: GLOBAL_COUNTER_KEY },
        data: { last_value: { increment: 1 } },
        select: { last_value: true },
      });
      return formatLeaveNo(updated.last_value);
=======
  year: number,
): Promise<string> {
  try {
    const updated = await tx.leaveCounter.upsert({
      where: { year },
      update: { last_value: { increment: 1 } },
      create: { year, last_value: 1 },
      select: { last_value: true },
    });
    return formatLeaveNo(year, updated.last_value);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const updated = await tx.leaveCounter.update({
        where: { year },
        data: { last_value: { increment: 1 } },
        select: { last_value: true },
      });
      return formatLeaveNo(year, updated.last_value);
>>>>>>> 96be8f8de13634d3aa1130fac506dfee9ff6da94
    }
    throw err;
  }
}
