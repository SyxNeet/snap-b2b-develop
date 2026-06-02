-- CreateTable
CREATE TABLE IF NOT EXISTS "B2BOrder" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,

    CONSTRAINT "B2BOrder_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "B2BOrder_shop_idx" ON "B2BOrder"("shop");
