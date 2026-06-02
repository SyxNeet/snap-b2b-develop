/*
  Warnings:

  - The values [SELECTED_MARKETS] on the enum `ApplyMarketsType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ApplyMarketsType_new" AS ENUM ('ALL_MARKETS', 'SPECIFIC_MARKETS');
ALTER TABLE "SettingB2BPricing" ALTER COLUMN "applyMarketsType" TYPE "ApplyMarketsType_new" USING ("applyMarketsType"::text::"ApplyMarketsType_new");
ALTER TYPE "ApplyMarketsType" RENAME TO "ApplyMarketsType_old";
ALTER TYPE "ApplyMarketsType_new" RENAME TO "ApplyMarketsType";
DROP TYPE "ApplyMarketsType_old";
COMMIT;
