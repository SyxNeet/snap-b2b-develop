/*
  Warnings:

  - You are about to drop the column `data` on the `B2bCustomer` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "B2bCustomer" DROP COLUMN "data",
ADD COLUMN     "answers" JSONB;

-- AlterTable
ALTER TABLE "RegistrationForm" ADD COLUMN     "customerTag" TEXT;
