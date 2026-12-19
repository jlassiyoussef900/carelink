-- CreateEnum
CREATE TYPE "intake_status" AS ENUM ('taken', 'missed');

-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'treatment_reminder';
ALTER TYPE "notification_type" ADD VALUE 'treatment_refill';

-- CreateTable
CREATE TABLE "treatments" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "medicine_id" UUID,
    "name" TEXT NOT NULL,
    "dose" TEXT NOT NULL,
    "times" INTEGER[] NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE,
    "instructions" TEXT,
    "units_left" INTEGER,
    "units_per_dose" INTEGER NOT NULL DEFAULT 1,
    "reminded_until" TIMESTAMPTZ(3),
    "refill_notice_at" TIMESTAMPTZ(3),
    "stopped_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "treatments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "treatment_intakes" (
    "id" UUID NOT NULL,
    "treatment_id" UUID NOT NULL,
    "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "intake_status" NOT NULL,
    "units_taken" INTEGER NOT NULL DEFAULT 0,
    "recorded_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "treatment_intakes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "treatments_patient_id_idx" ON "treatments"("patient_id");

-- CreateIndex
CREATE UNIQUE INDEX "treatment_intakes_treatment_id_scheduled_at_key" ON "treatment_intakes"("treatment_id", "scheduled_at");

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatments" ADD CONSTRAINT "treatments_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "treatment_intakes" ADD CONSTRAINT "treatment_intakes_treatment_id_fkey" FOREIGN KEY ("treatment_id") REFERENCES "treatments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The rules the API checks, kept by the database too.
ALTER TABLE "treatments"
    ADD CONSTRAINT "treatments_times_check" CHECK (cardinality("times") BETWEEN 1 AND 6 AND 0 <= ALL ("times") AND 1440 > ALL ("times")),
    ADD CONSTRAINT "treatments_dates_check" CHECK ("end_date" IS NULL OR "end_date" >= "start_date"),
    ADD CONSTRAINT "treatments_units_left_check" CHECK ("units_left" IS NULL OR "units_left" >= 0),
    ADD CONSTRAINT "treatments_units_per_dose_check" CHECK ("units_per_dose" BETWEEN 1 AND 20);

-- A dose takes off at most what a dose is.
ALTER TABLE "treatment_intakes" ADD CONSTRAINT "treatment_intakes_units_taken_check"
  CHECK (units_taken BETWEEN 0 AND 20);
