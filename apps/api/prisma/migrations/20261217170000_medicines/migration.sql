-- CreateEnum
CREATE TYPE "stock_status" AS ENUM ('available', 'low', 'out_of_stock');

-- CreateTable
CREATE TABLE "medicines" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "molecule" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "stock" "stock_status" NOT NULL,
    "stock_updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "search_text" TEXT NOT NULL,

    CONSTRAINT "medicines_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "medicines_molecule_dosage_form_idx" ON "medicines"("molecule", "dosage", "form");

-- CreateIndex
CREATE UNIQUE INDEX "medicines_name_dosage_form_key" ON "medicines"("name", "dosage", "form");
