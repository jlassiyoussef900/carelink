-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'slot_freed';

-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "reminded_day_at" TIMESTAMPTZ(3),
ADD COLUMN     "reminded_soon_at" TIMESTAMPTZ(3);
