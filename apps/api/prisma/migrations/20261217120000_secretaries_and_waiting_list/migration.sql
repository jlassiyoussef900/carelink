-- AlterTable
ALTER TABLE "appointments" ADD COLUMN     "checked_in_at" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "doctor_secretaries" (
    "doctor_id" UUID NOT NULL,
    "secretary_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "doctor_secretaries_pkey" PRIMARY KEY ("doctor_id","secretary_id")
);

-- CreateIndex
CREATE INDEX "doctor_secretaries_secretary_id_idx" ON "doctor_secretaries"("secretary_id");

-- AddForeignKey
ALTER TABLE "doctor_secretaries" ADD CONSTRAINT "doctor_secretaries_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "doctor_secretaries" ADD CONSTRAINT "doctor_secretaries_secretary_id_fkey" FOREIGN KEY ("secretary_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
