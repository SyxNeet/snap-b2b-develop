-- CreateTable
CREATE TABLE "QuickOrderForm" (
    "id" SERIAL NOT NULL,
    "shop" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "title" TEXT NOT NULL DEFAULT '',
    "applyProductType" "ApplyProductType" NOT NULL,
    "applyProductValue" JSONB NOT NULL,
    "productsPerPage" INTEGER NOT NULL,
    "displayedElements" TEXT[],
    "configCheckoutBtn" JSONB NOT NULL,
    "configGoToCartBtn" JSONB NOT NULL,
    "configAddToCartBtn" JSONB NOT NULL,
    "configChooseVariantBtn" JSONB NOT NULL,

    CONSTRAINT "QuickOrderForm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "QuickOrderForm_shop_key" ON "QuickOrderForm"("shop");
