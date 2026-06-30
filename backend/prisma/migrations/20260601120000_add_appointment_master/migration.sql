-- AlterTable
ALTER TABLE "Appointment" ADD COLUMN "masterId" TEXT;

-- CreateIndex
CREATE INDEX "Appointment_masterId_idx" ON "Appointment"("masterId");

-- CreateIndex
CREATE INDEX "Appointment_salonId_masterId_idx" ON "Appointment"("salonId", "masterId");

-- AddForeignKey
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_masterId_fkey" FOREIGN KEY ("masterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
