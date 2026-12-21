-- CreateTable
CREATE TABLE "doctor_time_off" (
    "id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "starts_on" DATE NOT NULL,
    "ends_on" DATE NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doctor_time_off_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultation_notes" (
    "appointment_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "text" TEXT NOT NULL,
    "follow_up_on" DATE,
    "follow_up_done_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "consultation_notes_pkey" PRIMARY KEY ("appointment_id")
);

-- CreateIndex
CREATE INDEX "doctor_time_off_doctor_id_ends_on_idx" ON "doctor_time_off"("doctor_id", "ends_on");

-- CreateIndex
CREATE INDEX "consultation_notes_doctor_id_follow_up_on_idx" ON "consultation_notes"("doctor_id", "follow_up_on");

-- AddForeignKey
ALTER TABLE "doctor_time_off" ADD CONSTRAINT "doctor_time_off_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultation_notes" ADD CONSTRAINT "consultation_notes_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultation_notes" ADD CONSTRAINT "consultation_notes_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Checks the Prisma schema can't express.
ALTER TABLE "doctor_time_off" ADD CONSTRAINT "doctor_time_off_check"
  CHECK (ends_on >= starts_on AND ends_on - starts_on <= 365
    AND (reason IS NULL OR length(btrim(reason)) BETWEEN 1 AND 120));
ALTER TABLE "doctor_time_off" ADD CONSTRAINT "doctor_time_off_no_overlap"
  EXCLUDE USING gist (doctor_id WITH =, daterange(starts_on, ends_on, '[]') WITH &&);

ALTER TABLE "consultation_notes" ADD CONSTRAINT "consultation_notes_check"
  CHECK (length(btrim(text)) BETWEEN 1 AND 4000
    AND (follow_up_done_at IS NULL OR follow_up_on IS NOT NULL));
