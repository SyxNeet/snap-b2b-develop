-- CreateTable
CREATE TABLE "SettingTaxDisplay" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "applyCustomers" JSONB NOT NULL,
    "applyProducts" JSONB NOT NULL,
    "taxDisplay" JSONB NOT NULL,
    "applyFor" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingTaxDisplay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SettingTaxDisplay_shop_key" ON "SettingTaxDisplay"("shop");
