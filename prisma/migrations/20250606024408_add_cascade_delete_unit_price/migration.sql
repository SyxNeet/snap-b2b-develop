-- DropForeignKey
ALTER TABLE "SettingProductVariantUnitPrice" DROP CONSTRAINT "SettingProductVariantUnitPrice_settingUnitPriceId_fkey";

-- AddForeignKey
ALTER TABLE "SettingProductVariantUnitPrice" ADD CONSTRAINT "SettingProductVariantUnitPrice_settingUnitPriceId_fkey" FOREIGN KEY ("settingUnitPriceId") REFERENCES "SettingUnitPrice"("id") ON DELETE CASCADE ON UPDATE CASCADE;
