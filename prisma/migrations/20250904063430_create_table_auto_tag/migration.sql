-- CreateEnum
CREATE TYPE "AutoTagStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "AutoTagRule" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "ruleName" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "eventStart" TEXT NOT NULL,
    "combination" TEXT NOT NULL DEFAULT 'AND',
    "conditions" JSONB NOT NULL,
    "actions" JSONB NOT NULL,
    "status" "AutoTagStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AutoTagRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AutoTagRule_shop_idx" ON "AutoTagRule"("shop");

-- CreateIndex
CREATE UNIQUE INDEX "AutoTagRule_shop_priority_key" ON "AutoTagRule"("shop", "priority");
