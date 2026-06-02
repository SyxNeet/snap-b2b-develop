/*
  Warnings:

  - You are about to drop the column `configGoToCartBtn` on the `QuickOrderForm` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "QuickOrderForm" DROP COLUMN "configGoToCartBtn",
ADD COLUMN     "translations" JSONB;
