-- CreateEnum
CREATE TYPE "ShippingApplyCustomerType" AS ENUM ('ALL_CUSTOMERS', 'LOGGED_IN_CUSTOMERS', 'NON_LOGGED_IN_CUSTOMERS', 'SPECIFIC_CUSTOMERS', 'CUSTOMER_HAS_TAGS');

-- CreateEnum
CREATE TYPE "ShippingRateBaseOn" AS ENUM ('QUANTITY_RANGE', 'AMOUNT_RANGE', 'WEIGHT_RANGE');

-- CreateEnum
CREATE TYPE "RateCalculationType" AS ENUM ('PERCENTAGE', 'AMOUNT');

-- CreateEnum
CREATE TYPE "WeightUnit" AS ENUM ('kg', 'g', 'lb', 'oz');

-- CreateTable
CREATE TABLE "ShippingRule" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "baseOn" "ShippingRateBaseOn" NOT NULL,
    "applyToCustomerType" "ShippingApplyCustomerType" NOT NULL,
    "applyToCustomerValue" JSONB NOT NULL,
    "limitAppliedInTotal" BOOLEAN NOT NULL DEFAULT false,
    "limitAppliedInTotalValue" TEXT,
    "limitAppliedPerCustomer" BOOLEAN NOT NULL DEFAULT false,
    "limitAppliedPerCustomerValue" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShippingRateRange" (
    "id" SERIAL NOT NULL,
    "shippingRuleId" INTEGER NOT NULL,
    "from" DOUBLE PRECISION NOT NULL,
    "to" DOUBLE PRECISION NOT NULL,
    "rateCalculation" "RateCalculationType" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "unit" "WeightUnit",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingRateRange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ShippingRule_shop_priority_key" ON "ShippingRule"("shop", "priority");

-- CreateIndex
CREATE INDEX "ShippingRateRange_shippingRuleId_idx" ON "ShippingRateRange"("shippingRuleId");

-- AddForeignKey
ALTER TABLE "ShippingRateRange" ADD CONSTRAINT "ShippingRateRange_shippingRuleId_fkey" FOREIGN KEY ("shippingRuleId") REFERENCES "ShippingRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
