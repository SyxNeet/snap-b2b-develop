-- CreateIndex
CREATE INDEX "idx_shop_type_dates" ON "SettingB2BPricing"("shop", "settingB2BPricingType", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "idx_shop_type_priority" ON "SettingB2BPricing"("shop", "settingB2BPricingType", "priority");
