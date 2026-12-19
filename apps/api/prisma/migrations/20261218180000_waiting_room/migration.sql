-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "notification_type" ADD VALUE 'queue_next';
ALTER TYPE "notification_type" ADD VALUE 'queue_turn';

-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "completed_at" TIMESTAMPTZ(3),
ADD COLUMN     "started_at" TIMESTAMPTZ(3);

-- Consultations already running get a start time, so they can be finished.
UPDATE "appointments"
SET "started_at" = LEAST(COALESCE("checked_in_at", "starts_at"), now())
WHERE "status" = 'in_progress';

-- A consultation ends after it starts.
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_consultation_times_check"
  CHECK (completed_at IS NULL OR (started_at IS NOT NULL AND completed_at >= started_at));
