-- CreateEnum
CREATE TYPE "TimelineEventType" AS ENUM ('RECORD_CREATED', 'STATUS_CHANGED', 'TECHNICIAN_ASSIGNED', 'TECHNICIAN_UNASSIGNED', 'NOTE_ADDED', 'DESCRIPTION_UPDATED', 'SCHEDULE_UPDATED');

-- AlterTable
ALTER TABLE "ServiceRecord" ADD COLUMN     "serviceDate" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ServiceTimelineEvent" (
    "id" TEXT NOT NULL,
    "serviceRecordId" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "eventType" "TimelineEventType" NOT NULL,
    "previousStatus" "ServiceStatus",
    "newStatus" "ServiceStatus",
    "targetTechnicianId" TEXT,
    "note" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ServiceTimelineEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ServiceTimelineEvent_serviceRecordId_createdAt_idx" ON "ServiceTimelineEvent"("serviceRecordId", "createdAt");

-- CreateIndex
CREATE INDEX "ServiceTimelineEvent_actorId_idx" ON "ServiceTimelineEvent"("actorId");

-- CreateIndex
CREATE INDEX "ServiceTimelineEvent_targetTechnicianId_idx" ON "ServiceTimelineEvent"("targetTechnicianId");

-- CreateIndex
CREATE INDEX "ServiceTimelineEvent_eventType_idx" ON "ServiceTimelineEvent"("eventType");

-- CreateIndex
CREATE INDEX "ServiceTimelineEvent_createdAt_idx" ON "ServiceTimelineEvent"("createdAt");

-- CreateIndex
CREATE INDEX "ServiceRecord_serviceDate_idx" ON "ServiceRecord"("serviceDate");

-- AddForeignKey
ALTER TABLE "ServiceTimelineEvent" ADD CONSTRAINT "ServiceTimelineEvent_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceTimelineEvent" ADD CONSTRAINT "ServiceTimelineEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceTimelineEvent" ADD CONSTRAINT "ServiceTimelineEvent_targetTechnicianId_fkey" FOREIGN KEY ("targetTechnicianId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Enforce append-only immutability on ServiceTimelineEvent at the database level
CREATE OR REPLACE FUNCTION prevent_timeline_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'ServiceTimelineEvent is append-only and cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER service_timeline_event_immutable
BEFORE UPDATE OR DELETE ON "ServiceTimelineEvent"
FOR EACH ROW
EXECUTE FUNCTION prevent_timeline_mutation();
