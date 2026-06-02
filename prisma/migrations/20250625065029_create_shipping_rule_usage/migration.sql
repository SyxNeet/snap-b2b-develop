-- AlterTable
ALTER TABLE "ShippingRule" ADD COLUMN     "totalUsageCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ShippingRuleCustomerUsage" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "shippingRuleId" INTEGER NOT NULL,
    "customerId" TEXT NOT NULL,
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShippingRuleCustomerUsage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ShippingRuleCustomerUsage_shop_customerId_idx" ON "ShippingRuleCustomerUsage"("shop", "customerId");

-- CreateIndex
CREATE INDEX "ShippingRuleCustomerUsage_shippingRuleId_idx" ON "ShippingRuleCustomerUsage"("shippingRuleId");

-- CreateIndex
CREATE UNIQUE INDEX "ShippingRuleCustomerUsage_shop_shippingRuleId_customerId_key" ON "ShippingRuleCustomerUsage"("shop", "shippingRuleId", "customerId");

-- AddForeignKey
ALTER TABLE "ShippingRuleCustomerUsage" ADD CONSTRAINT "ShippingRuleCustomerUsage_shippingRuleId_fkey" FOREIGN KEY ("shippingRuleId") REFERENCES "ShippingRule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
