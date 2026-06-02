-- CreateTable
CREATE TABLE "Merchant" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "phoneNumber" TEXT,
    "country" TEXT,
    "timezone" TEXT,
    "currency" TEXT,
    "isInstall" BOOLEAN,
    "installAt" TIMESTAMP(3),
    "uninstallAt" TIMESTAMP(3),
    "reinstallAt" TIMESTAMP(3),
    "subscriptionPlan" TEXT,
    "shopifyPlan" TEXT,
    "approveCharge" BOOLEAN,
    "crispEmails" TEXT[],
    "storefrontAccessToken" TEXT,
    "enableCopyright" BOOLEAN NOT NULL DEFAULT true,
    "isReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Merchant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_shop_key" ON "Merchant"("shop");
