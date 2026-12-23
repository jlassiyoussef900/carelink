-- CreateEnum
CREATE TYPE "clinic_kind" AS ENUM ('clinic', 'hospital');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "notification_type" ADD VALUE 'clinic_invitation';
ALTER TYPE "notification_type" ADD VALUE 'clinic_update';

-- AlterEnum
ALTER TYPE "role" ADD VALUE 'clinic';

-- CreateTable
CREATE TABLE "clinics" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "clinic_kind" NOT NULL DEFAULT 'clinic',
    "city_id" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT,
    "presentation" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "clinics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_staff" (
    "clinic_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_staff_pkey" PRIMARY KEY ("clinic_id","user_id")
);

-- CreateTable
CREATE TABLE "clinic_departments" (
    "id" SERIAL NOT NULL,
    "clinic_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "services" TEXT,

    CONSTRAINT "clinic_departments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_doctors" (
    "clinic_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "department_id" INTEGER,
    "invited_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMPTZ(3),

    CONSTRAINT "clinic_doctors_pkey" PRIMARY KEY ("clinic_id","doctor_id")
);

-- CreateIndex
CREATE INDEX "clinics_city_id_name_idx" ON "clinics"("city_id", "name");

-- CreateIndex
CREATE INDEX "clinic_staff_user_id_idx" ON "clinic_staff"("user_id");

-- CreateIndex
CREATE INDEX "clinic_departments_clinic_id_idx" ON "clinic_departments"("clinic_id");

-- CreateIndex
CREATE INDEX "clinic_doctors_doctor_id_idx" ON "clinic_doctors"("doctor_id");

-- CreateIndex
CREATE INDEX "clinic_doctors_department_id_idx" ON "clinic_doctors"("department_id");

-- AddForeignKey
ALTER TABLE "clinics" ADD CONSTRAINT "clinics_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_staff" ADD CONSTRAINT "clinic_staff_clinic_id_fkey" FOREIGN KEY ("clinic_id") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_staff" ADD CONSTRAINT "clinic_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_departments" ADD CONSTRAINT "clinic_departments_clinic_id_fkey" FOREIGN KEY ("clinic_id") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_doctors" ADD CONSTRAINT "clinic_doctors_clinic_id_fkey" FOREIGN KEY ("clinic_id") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_doctors" ADD CONSTRAINT "clinic_doctors_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_doctors" ADD CONSTRAINT "clinic_doctors_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "clinic_departments"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Rules the Prisma schema can't express.
ALTER TABLE "clinics" ADD CONSTRAINT "clinics_check"
  CHECK (length(btrim(name)) BETWEEN 1 AND 120
    AND length(btrim(address)) BETWEEN 1 AND 200
    AND (presentation IS NULL OR length(btrim(presentation)) BETWEEN 1 AND 1000));
ALTER TABLE "clinic_departments" ADD CONSTRAINT "clinic_departments_check"
  CHECK (length(btrim(name)) BETWEEN 1 AND 120
    AND (services IS NULL OR length(btrim(services)) BETWEEN 1 AND 500));
CREATE UNIQUE INDEX "clinic_departments_name_key" ON "clinic_departments" ("clinic_id", lower(name));
-- A doctor belongs to one clinic at a time; several invitations may wait.
CREATE UNIQUE INDEX "clinic_doctors_one_clinic_key" ON "clinic_doctors" ("doctor_id")
  WHERE accepted_at IS NOT NULL;
