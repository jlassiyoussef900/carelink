-- CreateEnum
CREATE TYPE "family_link_kind" AS ENUM ('guardian', 'caregiver');

-- CreateEnum
CREATE TYPE "family_relationship" AS ENUM ('parent', 'child', 'spouse', 'sibling', 'other');

-- CreateEnum
CREATE TYPE "family_link_status" AS ENUM ('pending', 'active', 'ended');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "notification_type" ADD VALUE 'family_invitation';
ALTER TYPE "notification_type" ADD VALUE 'family_update';

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "password_hash" DROP NOT NULL;

-- CreateTable
CREATE TABLE "family_links" (
    "id" UUID NOT NULL,
    "patient_id" UUID NOT NULL,
    "member_id" UUID NOT NULL,
    "kind" "family_link_kind" NOT NULL,
    "relationship" "family_relationship" NOT NULL,
    "status" "family_link_status" NOT NULL,
    "can_appointments" BOOLEAN NOT NULL DEFAULT false,
    "can_treatments" BOOLEAN NOT NULL DEFAULT false,
    "can_record" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at" TIMESTAMPTZ(3),
    "ended_at" TIMESTAMPTZ(3),

    CONSTRAINT "family_links_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "family_links_member_id_status_idx" ON "family_links"("member_id", "status");

-- CreateIndex
CREATE INDEX "family_links_patient_id_status_idx" ON "family_links"("patient_id", "status");

-- AddForeignKey
ALTER TABLE "family_links" ADD CONSTRAINT "family_links_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patient_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_links" ADD CONSTRAINT "family_links_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A child has neither an email nor a password.
ALTER TABLE "users" ADD CONSTRAINT "users_login_check"
  CHECK (("email" IS NULL) = ("password_hash" IS NULL));

ALTER TABLE "family_links"
  ADD CONSTRAINT "family_links_some_access_check"
    CHECK ("can_appointments" OR "can_treatments" OR "can_record"),
  ADD CONSTRAINT "family_links_guardian_check"
    CHECK ("kind" <> 'guardian' OR
      ("can_appointments" AND "can_treatments" AND "can_record" AND "status" <> 'pending')),
  ADD CONSTRAINT "family_links_ended_check"
    CHECK (("status" = 'ended') = ("ended_at" IS NOT NULL));

CREATE UNIQUE INDEX "family_links_open_key"
  ON "family_links" ("patient_id", "member_id") WHERE "status" <> 'ended';
CREATE UNIQUE INDEX "family_links_guardian_key"
  ON "family_links" ("patient_id") WHERE "kind" = 'guardian' AND "status" <> 'ended';
