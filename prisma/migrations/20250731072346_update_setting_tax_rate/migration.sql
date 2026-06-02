/*
  Warnings:

  - A unique constraint covering the columns `[shop,priority]` on the table `SettingTaxDisplay` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[shop]` on the table `SettingTaxRate` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "SettingTaxDisplay_shop_priority_key" ON "SettingTaxDisplay"("shop", "priority");

-- CreateIndex
CREATE UNIQUE INDEX "SettingTaxRate_shop_key" ON "SettingTaxRate"("shop");
