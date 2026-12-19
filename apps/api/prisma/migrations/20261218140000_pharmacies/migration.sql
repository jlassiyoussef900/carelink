-- AlterEnum
ALTER TYPE "role" ADD VALUE 'pharmacist';

-- CreateTable
CREATE TABLE "pharmacies" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "city_id" INTEGER NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pharmacies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_hours" (
    "id" SERIAL NOT NULL,
    "pharmacy_id" UUID NOT NULL,
    "weekday" INTEGER NOT NULL,
    "opens_at" INTEGER NOT NULL,
    "closes_at" INTEGER NOT NULL,

    CONSTRAINT "pharmacy_hours_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_duties" (
    "id" UUID NOT NULL,
    "pharmacy_id" UUID NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pharmacy_duties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pharmacy_stock" (
    "pharmacy_id" UUID NOT NULL,
    "medicine_id" UUID NOT NULL,
    "status" "stock_status" NOT NULL,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "pharmacy_stock_pkey" PRIMARY KEY ("pharmacy_id","medicine_id")
);

-- CreateTable
CREATE TABLE "pharmacy_staff" (
    "pharmacy_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pharmacy_staff_pkey" PRIMARY KEY ("pharmacy_id","user_id")
);

-- CreateIndex
CREATE INDEX "pharmacies_city_id_name_idx" ON "pharmacies"("city_id", "name");

-- CreateIndex
CREATE INDEX "pharmacy_hours_pharmacy_id_weekday_idx" ON "pharmacy_hours"("pharmacy_id", "weekday");

-- CreateIndex
CREATE INDEX "pharmacy_duties_pharmacy_id_ends_at_idx" ON "pharmacy_duties"("pharmacy_id", "ends_at");

-- CreateIndex
CREATE INDEX "pharmacy_stock_medicine_id_status_idx" ON "pharmacy_stock"("medicine_id", "status");

-- CreateIndex
CREATE INDEX "pharmacy_staff_user_id_idx" ON "pharmacy_staff"("user_id");

-- AddForeignKey
ALTER TABLE "pharmacies" ADD CONSTRAINT "pharmacies_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_hours" ADD CONSTRAINT "pharmacy_hours_pharmacy_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_duties" ADD CONSTRAINT "pharmacy_duties_pharmacy_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_stock" ADD CONSTRAINT "pharmacy_stock_pharmacy_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_stock" ADD CONSTRAINT "pharmacy_stock_medicine_id_fkey" FOREIGN KEY ("medicine_id") REFERENCES "medicines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_staff" ADD CONSTRAINT "pharmacy_staff_pharmacy_id_fkey" FOREIGN KEY ("pharmacy_id") REFERENCES "pharmacies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pharmacy_staff" ADD CONSTRAINT "pharmacy_staff_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Checks the Prisma schema can't express.
ALTER TABLE "pharmacies" ADD CONSTRAINT "pharmacies_text_check"
  CHECK (length(btrim(name)) BETWEEN 1 AND 120 AND length(btrim(address)) BETWEEN 1 AND 200);

ALTER TABLE "pharmacy_hours" ADD CONSTRAINT "pharmacy_hours_check"
  CHECK (weekday BETWEEN 1 AND 7 AND opens_at >= 0 AND opens_at < closes_at AND closes_at <= 1440);

-- A duty lasts at most one day, and two duties of one pharmacy never overlap.
ALTER TABLE "pharmacy_duties" ADD CONSTRAINT "pharmacy_duties_times_check"
  CHECK (ends_at > starts_at AND ends_at - starts_at <= interval '24 hours');
ALTER TABLE "pharmacy_duties" ADD CONSTRAINT "pharmacy_duties_no_overlap"
  EXCLUDE USING gist (pharmacy_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
