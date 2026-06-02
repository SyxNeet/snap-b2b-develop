-- CreateEnum
CREATE TYPE "Approval" AS ENUM ('auto', 'manual');

-- CreateEnum
CREATE TYPE "ExemptTax" AS ENUM ('yes', 'no');

-- CreateTable
CREATE TABLE "RegistrationForm" (
    "id" SERIAL NOT NULL,
    "shop" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "formName" TEXT NOT NULL,
    "ctaButton" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "approval" "Approval" NOT NULL,
    "exemptTax" "ExemptTax" NOT NULL,
    "submitMessage" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "rules" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegistrationForm_pkey" PRIMARY KEY ("id")
);
