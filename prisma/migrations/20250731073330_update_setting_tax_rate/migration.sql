/*
  Warnings:

  - A unique constraint covering the columns `[shop]` on the table `SettingTaxRate` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "SettingTaxRate_countries_key";

-- CreateIndex
CREATE UNIQUE INDEX "SettingTaxRate_shop_key" ON "SettingTaxRate"("shop");
