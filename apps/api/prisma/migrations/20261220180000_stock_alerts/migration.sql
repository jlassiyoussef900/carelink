-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'stock_back';

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "medicine_id" UUID;

-- CreateTable
CREATE TABLE "stock_alerts" (
    "patient_id" UUID NOT NULL,
    "medicine_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_alerts_pkey" PRIMARY KEY ("patient_id","medicine_id")
);

-- CreateIndex
CREATE INDEX "stock_alerts_medicine_id_idx" ON "stock_alerts"("medicine_id");

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_alerts" ADD CONSTRAINT "stock_alerts_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Checks the Prisma schema can't express.
-- A medicine is given only on a `stock_back` notice.
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_medicine_check"
  CHECK (medicine_id IS NULL OR type = 'stock_back');
