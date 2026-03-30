-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProspectType" ADD VALUE 'designer';
ALTER TYPE "ProspectType" ADD VALUE 'agenceur';
ALTER TYPE "ProspectType" ADD VALUE 'carreleur';

-- CreateTable
CREATE TABLE "ProspectCandidat" (
    "id" TEXT NOT NULL,
    "nomEntreprise" TEXT NOT NULL,
    "type" TEXT,
    "ville" TEXT,
    "canton" TEXT,
    "codePostal" TEXT,
    "adresse" TEXT,
    "email" TEXT,
    "telephone" TEXT,
    "siteWeb" TEXT,
    "contactPrincipal" TEXT,
    "specialisations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rawData" JSONB,
    "matchScore" DOUBLE PRECISION,
    "matchProspectId" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'en_attente',
    "reviewedAt" TIMESTAMP(3),
    "rejectedReason" TEXT,

    CONSTRAINT "ProspectCandidat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Signal" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "sourceUrl" TEXT,
    "detecteLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lu" BOOLEAN NOT NULL DEFAULT false,
    "prospectId" TEXT,

    CONSTRAINT "Signal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScrapeRun" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "canton" TEXT,
    "debutLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finLe" TIMESTAMP(3),
    "nbTrouves" INTEGER NOT NULL DEFAULT 0,
    "nbNouveau" INTEGER NOT NULL DEFAULT 0,
    "nbDoublons" INTEGER NOT NULL DEFAULT 0,
    "erreurs" JSONB,
    "statut" TEXT NOT NULL DEFAULT 'en_cours',

    CONSTRAINT "ScrapeRun_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Signal" ADD CONSTRAINT "Signal_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "Prospect"("id") ON DELETE SET NULL ON UPDATE CASCADE;
