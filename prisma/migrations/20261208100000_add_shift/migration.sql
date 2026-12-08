-- CreateTable
CREATE TABLE "Shift" (
    "shift_id" UUID NOT NULL,
    "shift_code" VARCHAR(20) NOT NULL,
    "shift_name" VARCHAR(100) NOT NULL,
    "start_time" TIME(6) NOT NULL,
    "end_time" TIME(6) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Shift_pkey" PRIMARY KEY ("shift_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Shift_shift_code_key" ON "Shift"("shift_code");

-- CreateIndex
CREATE UNIQUE INDEX "Shift_shift_name_key" ON "Shift"("shift_name");

-- Seed กะเริ่มต้น (แก้ไข/ปิดใช้งานได้ที่ /dashboard/hr/shifts)
INSERT INTO "Shift" ("shift_id", "shift_code", "shift_name", "start_time", "end_time", "is_active", "created_at", "updated_at")
VALUES (gen_random_uuid(), 'SHIFT001', 'กะปกติ', '08:00:00', '17:00:00', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("shift_code") DO NOTHING;
