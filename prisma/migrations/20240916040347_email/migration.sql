-- CreateEnum
CREATE TYPE "B2bEmailType" AS ENUM ('B1', 'B2', 'B3', 'B4');

-- CreateTable
CREATE TABLE "B2bEmail" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "type" "B2bEmailType" NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "B2bEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "B2bEmail_shop_type_key" ON "B2bEmail"("shop", "type");
