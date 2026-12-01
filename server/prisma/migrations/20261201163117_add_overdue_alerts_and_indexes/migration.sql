/*
  Warnings:

  - You are about to drop the column `alertDismissedAt` on the `ServiceRecord` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ServiceRecord" DROP COLUMN "alertDismissedAt";

-- CreateTable
CREATE TABLE "OverdueAlert" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "serviceRecordId" TEXT NOT NULL,
    "cycleNumber" INTEGER NOT NULL,
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "dismissedAt" TIMESTAMP(3),
    "dismissedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OverdueAlert_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OverdueAlert_serviceRecordId_key" ON "OverdueAlert"("serviceRecordId");

-- CreateIndex
CREATE INDEX "OverdueAlert_vehicleId_idx" ON "OverdueAlert"("vehicleId");

-- CreateIndex
CREATE INDEX "OverdueAlert_isDismissed_idx" ON "OverdueAlert"("isDismissed");

-- CreateIndex
CREATE INDEX "OverdueAlert_vehicleId_isDismissed_idx" ON "OverdueAlert"("vehicleId", "isDismissed");

-- CreateIndex
CREATE INDEX "OverdueAlert_dismissedById_idx" ON "OverdueAlert"("dismissedById");

-- CreateIndex
CREATE INDEX "OverdueAlert_createdAt_idx" ON "OverdueAlert"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "OverdueAlert_vehicleId_cycleNumber_key" ON "OverdueAlert"("vehicleId", "cycleNumber");

-- CreateIndex
CREATE INDEX "ServiceRecord_vehicleId_status_idx" ON "ServiceRecord"("vehicleId", "status");

-- CreateIndex
CREATE INDEX "ServiceRecord_status_completedAt_idx" ON "ServiceRecord"("status", "completedAt");

-- CreateIndex
CREATE INDEX "ServiceRecord_createdAt_idx" ON "ServiceRecord"("createdAt");

-- AddForeignKey
ALTER TABLE "OverdueAlert" ADD CONSTRAINT "OverdueAlert_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OverdueAlert" ADD CONSTRAINT "OverdueAlert_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OverdueAlert" ADD CONSTRAINT "OverdueAlert_dismissedById_fkey" FOREIGN KEY ("dismissedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
