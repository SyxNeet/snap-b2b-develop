-- CreateEnum
CREATE TYPE "NetTermApplyCustomerOption" AS ENUM ('LOGGED_IN_CUSTOMERS', 'SPECIFIC_CUSTOMERS', 'CUSTOMER_TAGS');

-- CreateEnum
CREATE TYPE "NetTermApplyProductOption" AS ENUM ('ALL_PRODUCTS', 'SPECIFIC_PRODUCTS', 'SPECIFIC_COLLECTIONS');

-- CreateEnum
CREATE TYPE "NetTermConditionType" AS ENUM ('MIN_ORDER_AMOUNT', 'MAX_ORDER_AMOUNT', 'MIN_ORDER_QUANTITY', 'MAX_ORDER_QUANTITY');

-- CreateEnum
CREATE TYPE "NetTermApplyNetTermWithinOption" AS ENUM ('DUE_ON_RECEIPT', 'DUE_ON_FULFILLMENT', 'WITHIN_7_DAYS', 'WITHIN_15_DAYS', 'WITHIN_30_DAYS', 'WITHIN_60_DAYS', 'WITHIN_90_DAYS', 'DUE_ON_SPECIFIC_DAY_OF_MONTH', 'CUSTOM');

-- CreateEnum
CREATE TYPE "NetTermStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "NetTerm" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "applyCustomerOptions" "NetTermApplyCustomerOption" NOT NULL,
    "applyCustomerValue" JSONB,
    "applyProductOption" "NetTermApplyProductOption" NOT NULL,
    "applyProductValue" JSONB,
    "conditionType" "NetTermConditionType" NOT NULL,
    "conditionValue" DECIMAL(65,30) NOT NULL,
    "applyNetTermWithinOption" "NetTermApplyNetTermWithinOption" NOT NULL,
    "applyNetTermWithinValue" JSONB,
    "isAutoAddTagOrders" BOOLEAN NOT NULL,
    "orderTag" TEXT NOT NULL,
    "isAutoSendInvoice" BOOLEAN NOT NULL,
    "formName" TEXT NOT NULL,
    "formFields" JSONB NOT NULL,
    "status" "NetTermStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NetTerm_pkey" PRIMARY KEY ("id")
);
