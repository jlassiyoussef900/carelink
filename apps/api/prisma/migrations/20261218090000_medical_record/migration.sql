-- CreateEnum
CREATE TYPE "medical_entry_kind" AS ENUM ('condition', 'allergy', 'vaccination', 'consultation');

-- CreateEnum
CREATE TYPE "entry_source" AS ENUM ('patient', 'doctor');

-- CreateEnum
CREATE TYPE "entry_status" AS ENUM ('current', 'replaced', 'entered_in_error');

-- CreateEnum
CREATE TYPE "allergy_severity" AS ENUM ('mild', 'moderate', 'severe');

-- CreateTable
CREATE TABLE "medical_entries" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "kind" "medical_entry_kind" NOT NULL,
    "title" TEXT NOT NULL,
    "details" TEXT,
    "occurred_on" DATE NOT NULL,
    "ended_on" DATE,
    "reaction" TEXT,
    "severity" "allergy_severity",
    "dose" TEXT,
    "appointment_id" UUID,
    "follow_up_on" DATE,
    "source" "entry_source" NOT NULL,
    "author_id" UUID,
    "status" "entry_status" NOT NULL DEFAULT 'current',
    "replaces_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medical_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "record_shares" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "shared_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "record_shares_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "medical_entries_replaces_id_key" ON "medical_entries"("replaces_id");

-- CreateIndex
CREATE INDEX "medical_entries_patient_id_status_occurred_on_idx" ON "medical_entries"("patient_id", "status", "occurred_on");

-- CreateIndex
CREATE INDEX "record_shares_doctor_id_revoked_at_idx" ON "record_shares"("doctor_id", "revoked_at");

-- CreateIndex
CREATE INDEX "record_shares_patient_id_revoked_at_idx" ON "record_shares"("patient_id", "revoked_at");

-- AddForeignKey
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_appointment_id_fkey" FOREIGN KEY ("appointment_id") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_replaces_id_fkey" FOREIGN KEY ("replaces_id") REFERENCES "medical_entries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "record_shares" ADD CONSTRAINT "record_shares_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "record_shares" ADD CONSTRAINT "record_shares_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- At most one current consultation summary per appointment.
CREATE UNIQUE INDEX "medical_entries_one_summary_per_appointment" ON "medical_entries"("appointment_id") WHERE "status" = 'current' AND "appointment_id" IS NOT NULL;

-- Only a consultation points to an appointment, and only a doctor writes one.
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_appointment_only_for_consultation" CHECK ("appointment_id" IS NULL OR "kind" = 'consultation');
ALTER TABLE "medical_entries" ADD CONSTRAINT "medical_entries_consultation_by_doctor" CHECK ("kind" <> 'consultation' OR "source" = 'doctor');

-- At most one open share per patient and doctor.
CREATE UNIQUE INDEX "record_shares_one_open_share" ON "record_shares"("patient_id", "doctor_id") WHERE "revoked_at" IS NULL;
