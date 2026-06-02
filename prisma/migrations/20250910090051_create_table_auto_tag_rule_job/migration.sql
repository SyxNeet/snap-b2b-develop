-- CreateTable
CREATE TABLE "AutoTagRuleActionJob" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "actionType" TEXT,
    "actionValue" TEXT,
    "scheduleActionType" TEXT,
    "scheduleActionValue" TEXT,
    "runAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutoTagRuleActionJob_pkey" PRIMARY KEY ("id")
);
