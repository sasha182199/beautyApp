-- CreateEnum
CREATE TYPE "AppointmentType" AS ENUM ('CLIENT', 'MODEL', 'TRAINING');

-- CreateEnum
CREATE TYPE "PriceMode" AS ENUM ('FULL', 'HALF', 'FREE', 'CUSTOM');

-- AlterTable
ALTER TABLE "Appointment"
  ADD COLUMN "type" "AppointmentType" NOT NULL DEFAULT 'CLIENT',
  ADD COLUMN "priceMode" "PriceMode" NOT NULL DEFAULT 'FULL',
  ADD COLUMN "customPrice" DOUBLE PRECISION,
  ADD COLUMN "trainingTitle" TEXT,
  ALTER COLUMN "clientName" DROP NOT NULL,
  ALTER COLUMN "clientPhone" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Appointment_salonId_type_idx" ON "Appointment"("salonId", "type");
