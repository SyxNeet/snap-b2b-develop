/*
  Warnings:

  - A unique constraint covering the columns `[shop,priority]` on the table `SettingB2BPricing` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "SettingB2BPricing_shop_priority_key" ON "SettingB2BPricing"("shop", "priority");
