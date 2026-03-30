-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."PipelineStatus" AS ENUM ('identifie', 'contacte', 'rdv', 'echantillons', 'chantier', 'actif');

-- CreateEnum
CREATE TYPE "public"."ProspectSource" AS ENUM ('sia', 'local_ch', 'fao', 'google', 'manual', 'referral');

-- CreateEnum
CREATE TYPE "public"."ProspectType" AS ENUM ('architecte', 'decorateur', 'poseur');

-- CreateEnum
CREATE TYPE "public"."Specialisation" AS ENUM ('residentiel_luxe', 'hotellerie', 'commercial', 'renovation', 'neuf', 'bureaux', 'public');

-- CreateTable
CREATE TABLE "public"."Contact" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "role" TEXT,
    "email" TEXT,
    "telephone" TEXT,
    "linkedin" TEXT,
    "principal" BOOLEAN NOT NULL DEFAULT false,
    "prospectId" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Contact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Note" (
    "id" TEXT NOT NULL,
    "contenu" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'note',
    "prospectId" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."ProjetDetecte" (
    "id" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "source" TEXT NOT NULL,
    "localisation" TEXT,
    "typeProjet" TEXT,
    "urlSource" TEXT,
    "prospectId" TEXT,
    "dateDetection" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjetDetecte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Prospect" (
    "id" TEXT NOT NULL,
    "nomEntreprise" TEXT NOT NULL,
    "type" "public"."ProspectType" NOT NULL,
    "adresse" TEXT,
    "ville" TEXT,
    "codePostal" TEXT,
    "canton" TEXT NOT NULL DEFAULT 'VD',
    "siteWeb" TEXT,
    "instagram" TEXT,
    "linkedinEntreprise" TEXT,
    "tailleEquipe" INTEGER,
    "anneeCreation" INTEGER,
    "score" INTEGER NOT NULL DEFAULT 0,
    "statutPipeline" "public"."PipelineStatus" NOT NULL DEFAULT 'identifie',
    "source" "public"."ProspectSource" NOT NULL DEFAULT 'manual',
    "specialisations" "public"."Specialisation"[],
    "telephone" TEXT,
    "email" TEXT,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "misAJourLe" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Prospect_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Prospect_canton_idx" ON "public"."Prospect"("canton" ASC);

-- CreateIndex
CREATE INDEX "Prospect_score_idx" ON "public"."Prospect"("score" DESC);

-- CreateIndex
CREATE INDEX "Prospect_statutPipeline_idx" ON "public"."Prospect"("statutPipeline" ASC);

-- CreateIndex
CREATE INDEX "Prospect_type_idx" ON "public"."Prospect"("type" ASC);

-- AddForeignKey
ALTER TABLE "public"."Contact" ADD CONSTRAINT "Contact_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "public"."Prospect"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Note" ADD CONSTRAINT "Note_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "public"."Prospect"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."ProjetDetecte" ADD CONSTRAINT "ProjetDetecte_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "public"."Prospect"("id") ON DELETE SET NULL ON UPDATE CASCADE;
