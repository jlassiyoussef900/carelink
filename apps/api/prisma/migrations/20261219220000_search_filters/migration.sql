-- CreateEnum
CREATE TYPE "language" AS ENUM ('ar', 'fr', 'en', 'it', 'de');

-- CreateEnum
CREATE TYPE "consultation_type" AS ENUM ('clinic', 'home');

-- AlterTable
ALTER TABLE "doctor_profiles"
ADD COLUMN "languages" "language"[] NOT NULL DEFAULT ARRAY[]::"language"[],
ADD COLUMN "consultation_types" "consultation_type"[] NOT NULL DEFAULT ARRAY['clinic']::"consultation_type"[],
-- A doctor sees patients somewhere.
ADD CONSTRAINT "doctor_profiles_consultation_types_check" CHECK (cardinality("consultation_types") > 0);
