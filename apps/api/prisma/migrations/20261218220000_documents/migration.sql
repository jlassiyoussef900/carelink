-- CreateEnum
CREATE TYPE "document_category" AS ENUM ('prescription', 'lab_result', 'imaging', 'report', 'vaccination', 'other');

-- CreateTable
CREATE TABLE "documents" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "category" "document_category" NOT NULL,
    "document_date" DATE,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "ai_text" TEXT,
    "ai_read_at" TIMESTAMPTZ(3),
    "text_checked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_contents" (
    "document_id" UUID NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "document_contents_pkey" PRIMARY KEY ("document_id")
);

-- CreateTable
CREATE TABLE "document_shares" (
    "document_id" UUID NOT NULL,
    "doctor_id" UUID NOT NULL,
    "shared_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(3),

    CONSTRAINT "document_shares_pkey" PRIMARY KEY ("document_id","doctor_id")
);

-- CreateIndex
CREATE INDEX "documents_patient_id_created_at_idx" ON "documents"("patient_id", "created_at");

-- CreateIndex
CREATE INDEX "document_shares_doctor_id_idx" ON "document_shares"("doctor_id");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_contents" ADD CONSTRAINT "document_contents_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_shares" ADD CONSTRAINT "document_shares_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_shares" ADD CONSTRAINT "document_shares_doctor_id_fkey" FOREIGN KEY ("doctor_id") REFERENCES "doctor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Checks the Prisma schema can't express.
ALTER TABLE "documents" ADD CONSTRAINT "documents_check"
  CHECK (length(btrim(title)) BETWEEN 1 AND 120
    AND size_bytes BETWEEN 1 AND 5242880
    AND mime_type IN ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')
    AND (ai_text IS NULL OR length(ai_text) <= 8000)
    AND (text_checked_at IS NULL OR ai_text IS NOT NULL));

ALTER TABLE "document_contents" ADD CONSTRAINT "document_contents_size_check"
  CHECK (octet_length(data) BETWEEN 1 AND 5242880);
