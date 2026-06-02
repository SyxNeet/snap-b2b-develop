/*
  Warnings:

  - The `subscriptionPlan` column on the `Merchant` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- CreateEnum
CREATE TYPE "SubscriptionPlan" AS ENUM ('free', 'freeV0', 'subscription', 'subscriptionV0');

-- AlterTable
ALTER TABLE "Merchant" DROP COLUMN "subscriptionPlan",
ADD COLUMN     "subscriptionPlan" "SubscriptionPlan" DEFAULT 'free';
