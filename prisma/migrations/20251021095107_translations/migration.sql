-- CreateTable
CREATE TABLE "B2BTranslation" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "language" JSONB NOT NULL,
    "translations" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "B2BTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "B2BTranslation_shop_idx" ON "B2BTranslation"("shop");
