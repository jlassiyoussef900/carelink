-- AlterEnum
ALTER TYPE "notification_type" ADD VALUE 'lab_result';

-- AlterEnum
ALTER TYPE "role" ADD VALUE 'lab';

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "lab_id" UUID;

-- CreateTable
CREATE TABLE "labs" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city_id" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "labs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_staff" (
    "lab_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lab_staff_pkey" PRIMARY KEY ("lab_id","user_id")
);

-- CreateTable
CREATE TABLE "lab_services" (
    "id" SERIAL NOT NULL,
    "lab_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "price_millimes" INTEGER,
    "delay_days" INTEGER,

    CONSTRAINT "lab_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_patient_links" (
    "lab_id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "allowed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawn_at" TIMESTAMPTZ(3),

    CONSTRAINT "lab_patient_links_pkey" PRIMARY KEY ("lab_id","patient_id")
);

-- CreateIndex
CREATE INDEX "labs_city_id_name_idx" ON "labs"("city_id", "name");

-- CreateIndex
CREATE INDEX "lab_staff_user_id_idx" ON "lab_staff"("user_id");

-- CreateIndex
CREATE INDEX "lab_services_lab_id_idx" ON "lab_services"("lab_id");

-- CreateIndex
CREATE INDEX "lab_patient_links_patient_id_idx" ON "lab_patient_links"("patient_id");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "labs" ADD CONSTRAINT "labs_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_staff" ADD CONSTRAINT "lab_staff_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_staff" ADD CONSTRAINT "lab_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_services" ADD CONSTRAINT "lab_services_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_patient_links" ADD CONSTRAINT "lab_patient_links_lab_id_fkey" FOREIGN KEY ("lab_id") REFERENCES "labs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_patient_links" ADD CONSTRAINT "lab_patient_links_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Checks the Prisma schema can't express.
ALTER TABLE "labs" ADD CONSTRAINT "labs_check"
  CHECK (length(btrim(name)) BETWEEN 1 AND 120 AND length(btrim(address)) BETWEEN 1 AND 200);
ALTER TABLE "lab_services" ADD CONSTRAINT "lab_services_check"
  CHECK (length(btrim(name)) BETWEEN 1 AND 120
    AND (price_millimes IS NULL OR price_millimes BETWEEN 0 AND 10000000)
    AND (delay_days IS NULL OR delay_days BETWEEN 0 AND 60));
CREATE UNIQUE INDEX "lab_services_name_key" ON "lab_services" ("lab_id", lower(name));
ALTER TABLE "lab_patient_links" ADD CONSTRAINT "lab_patient_links_check"
  CHECK (withdrawn_at IS NULL OR withdrawn_at >= allowed_at);
-- A result from a lab is always a lab result.
ALTER TABLE "documents" ADD CONSTRAINT "documents_lab_check"
  CHECK (lab_id IS NULL OR category = 'lab_result');
