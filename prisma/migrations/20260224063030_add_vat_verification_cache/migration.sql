-- CreateTable
CREATE TABLE "VatVerificationCache" (
    "id" SERIAL NOT NULL,
    "vatNumber" TEXT NOT NULL,
    "countryIso" VARCHAR(2) NOT NULL,
    "valid" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VatVerificationCache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "VatVerificationCache_vatNumber_countryIso_key" ON "VatVerificationCache"("vatNumber", "countryIso");
