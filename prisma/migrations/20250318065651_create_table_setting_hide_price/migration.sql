-- CreateTable
CREATE TABLE "SettingHidePrice" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "setting" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SettingHidePrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SettingHidePrice_shop_key" ON "SettingHidePrice"("shop");
