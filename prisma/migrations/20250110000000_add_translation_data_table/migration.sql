-- CreateTable
CREATE TABLE "TranslationData" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "language" JSONB NOT NULL,
    "translations" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TranslationData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TranslationData_shop_resourceId_resourceType_key" ON "TranslationData"("shop", "resourceId", "resourceType");

-- CreateIndex
CREATE INDEX "TranslationData_shop_idx" ON "TranslationData"("shop");

-- CreateIndex
CREATE INDEX "TranslationData_resourceType_idx" ON "TranslationData"("resourceType");
