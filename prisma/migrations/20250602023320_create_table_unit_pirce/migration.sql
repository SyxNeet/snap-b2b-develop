-- CreateTable
CREATE TABLE "ProductUnitPrice" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "image" JSONB,
    "unitOfMeasurement" TEXT NOT NULL,
    "numberOfUnits" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductUnitPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductVariantUnitPrice" (
    "id" TEXT NOT NULL,
    "productUnitPriceId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "unitOfMeasurement" TEXT NOT NULL,
    "numberOfUnits" TEXT NOT NULL,
    "priceFormat" TEXT NOT NULL,

    CONSTRAINT "ProductVariantUnitPrice_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProductUnitPrice_productId_key" ON "ProductUnitPrice"("productId");

-- CreateIndex
CREATE INDEX "ProductVariantUnitPrice_productUnitPriceId_idx" ON "ProductVariantUnitPrice"("productUnitPriceId");

-- AddForeignKey
ALTER TABLE "ProductVariantUnitPrice" ADD CONSTRAINT "ProductVariantUnitPrice_productUnitPriceId_fkey" FOREIGN KEY ("productUnitPriceId") REFERENCES "ProductUnitPrice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
