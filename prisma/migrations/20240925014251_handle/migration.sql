/*
  Warnings:

  - You are about to drop the column `url` on the `RegistrationForm` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "RegistrationForm" DROP COLUMN "url",
ADD COLUMN     "handle" TEXT;
