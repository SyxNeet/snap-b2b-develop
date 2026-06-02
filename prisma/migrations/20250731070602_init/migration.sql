-- CreateTable
CREATE TABLE "SettingTaxRate" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "countries" JSONB NOT NULL,

    CONSTRAINT "SettingTaxRate_pkey" PRIMARY KEY ("id")
);
