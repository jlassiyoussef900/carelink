-- CreateEnum
CREATE TYPE "expense_category" AS ENUM ('consultation', 'medicines', 'analyses', 'imaging', 'dental', 'other');

-- CreateEnum
CREATE TYPE "reimbursement_status" AS ENUM ('to_send', 'sent', 'reimbursed', 'refused', 'not_applicable');

-- AlterEnum
ALTER TYPE "document_category" ADD VALUE 'invoice';

-- CreateTable
CREATE TABLE "expenses" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "child_id" UUID,
    "document_id" UUID,
    "spent_on" DATE NOT NULL,
    "category" "expense_category" NOT NULL,
    "payee" TEXT,
    "amount_millimes" INTEGER NOT NULL,
    "status" "reimbursement_status" NOT NULL DEFAULT 'to_send',
    "sent_on" DATE,
    "reimbursed_on" DATE,
    "reimbursed_millimes" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "expenses_patient_id_spent_on_idx" ON "expenses"("patient_id", "spent_on");

-- CreateIndex
CREATE INDEX "expenses_child_id_idx" ON "expenses"("child_id");

-- CreateIndex
CREATE INDEX "expenses_document_id_idx" ON "expenses"("document_id");

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "patient_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Checks the Prisma schema can't express.
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_amounts_check"
  CHECK (amount_millimes BETWEEN 1 AND 100000000
    AND (reimbursed_millimes IS NULL OR reimbursed_millimes BETWEEN 1 AND amount_millimes));
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_payee_check"
  CHECK (payee IS NULL OR length(btrim(payee)) BETWEEN 1 AND 120);
-- Each status has its own fields.
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_status_check"
  CHECK ((status = 'reimbursed') = (reimbursed_millimes IS NOT NULL)
    AND (status = 'reimbursed') = (reimbursed_on IS NOT NULL)
    AND (status <> 'sent' OR sent_on IS NOT NULL)
    AND (status NOT IN ('to_send', 'not_applicable') OR sent_on IS NULL));
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_dates_check"
  CHECK (sent_on >= spent_on AND reimbursed_on >= coalesce(sent_on, spent_on));
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_child_check" CHECK (child_id <> patient_id);
