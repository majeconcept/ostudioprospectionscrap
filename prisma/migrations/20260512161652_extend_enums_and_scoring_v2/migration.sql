-- CreateEnum
CREATE TYPE "SignalAchat" AS ENUM ('aucun', 'demenagement', 'levee_fonds', 'croissance_effectif', 'permis_construire', 'recommandation');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProspectSource" ADD VALUE 'places_api';
ALTER TYPE "ProspectSource" ADD VALUE 'vsi_asai';
ALTER TYPE "ProspectSource" ADD VALUE 'moneyhouse';
ALTER TYPE "ProspectSource" ADD VALUE 'houzz';
ALTER TYPE "ProspectSource" ADD VALUE 'linkedin';

-- AlterEnum
ALTER TYPE "ProspectType" ADD VALUE 'pme_tertiaire';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Specialisation" ADD VALUE 'avocats_notaires';
ALTER TYPE "Specialisation" ADD VALUE 'fiduciaire';
ALTER TYPE "Specialisation" ADD VALUE 'fintech';
ALTER TYPE "Specialisation" ADD VALUE 'biotech';
ALTER TYPE "Specialisation" ADD VALUE 'agence_com';
ALTER TYPE "Specialisation" ADD VALUE 'conseil';

-- AlterTable
ALTER TABLE "Prospect" ADD COLUMN     "dateSignalAchat" TIMESTAMP(3),
ADD COLUMN     "odooLeadId" INTEGER,
ADD COLUMN     "pushedToOdooAt" TIMESTAMP(3),
ADD COLUMN     "signalAchat" "SignalAchat" DEFAULT 'aucun',
ADD COLUMN     "tierQualification" TEXT;

-- CreateIndex
CREATE INDEX "Prospect_tierQualification_idx" ON "Prospect"("tierQualification");

-- CreateIndex
CREATE INDEX "Prospect_signalAchat_idx" ON "Prospect"("signalAchat");
