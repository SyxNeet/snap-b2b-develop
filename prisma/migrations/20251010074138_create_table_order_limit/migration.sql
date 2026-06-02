-- CreateEnum
CREATE TYPE "LimitLevel" AS ENUM ('PER_VARIANT', 'PER_PRODUCT', 'PER_ORDER');

-- CreateEnum
CREATE TYPE "LimitType" AS ENUM ('MIN_ORDER_QUANTITY', 'MAX_ORDER_QUANTITY', 'MIN_ORDER_AMOUNT', 'MAX_ORDER_AMOUNT');

-- CreateTable
CREATE TABLE "OrderLimit" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "applyCustomerType" "CustomerType" NOT NULL,
    "applyCustomerValue" JSONB,
    "excludeCustomers" BOOLEAN NOT NULL DEFAULT false,
    "excludeCustomerOption" "ExcludeCustomerOption" NOT NULL,
    "excludeCustomerValue" JSONB,
    "applyProductType" "ApplyProductType" NOT NULL,
    "applyProductValue" JSONB,
    "excludeProducts" BOOLEAN NOT NULL DEFAULT false,
    "excludeProductOption" "ExcludeProductOption" NOT NULL,
    "excludeProductValue" JSONB,
    "limitLevel" "LimitLevel" NOT NULL,
    "limitType" "LimitType" NOT NULL,
    "limitValue" DECIMAL(10,2) NOT NULL,
    "warningIcon" TEXT,
    "warningMessage" TEXT,
    "backgroundColor" TEXT,
    "textColor" TEXT,
    "textSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderLimit_pkey" PRIMARY KEY ("id")
);
