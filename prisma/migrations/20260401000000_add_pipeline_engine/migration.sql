-- Migration: add_pipeline_engine
-- Ajoute les champs pour le pipeline Google Maps + score qualification

-- Enum ProspectSource: add google_maps
ALTER TYPE "ProspectSource" ADD VALUE IF NOT EXISTS 'google_maps';

-- Prospect: nouveaux champs pipeline
ALTER TABLE "Prospect"
  ADD COLUMN IF NOT EXISTS "langue"                   TEXT NOT NULL DEFAULT 'fr',
  ADD COLUMN IF NOT EXISTS "scoreQualification"       INTEGER,
  ADD COLUMN IF NOT EXISTS "scoreDetail"              JSONB,
  ADD COLUMN IF NOT EXISTS "scoreManual"              BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "googleMapsUrl"            TEXT,
  ADD COLUMN IF NOT EXISTS "googleRating"             DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "googleReviewCount"        INTEGER,
  ADD COLUMN IF NOT EXISTS "instagramHandle"          TEXT,
  ADD COLUMN IF NOT EXISTS "instagramFollowers"       INTEGER,
  ADD COLUMN IF NOT EXISTS "linkedinUrl"              TEXT,
  ADD COLUMN IF NOT EXISTS "facebookUrl"              TEXT,
  ADD COLUMN IF NOT EXISTS "pressArticles"            JSONB,
  ADD COLUMN IF NOT EXISTS "lastEnrichedPipelineAt"   TIMESTAMP(3);

-- Index sur scoreQualification
CREATE INDEX IF NOT EXISTS "Prospect_scoreQualification_idx" ON "Prospect"("scoreQualification" DESC);

-- ProspectCandidat: nouveaux champs pipeline
ALTER TABLE "ProspectCandidat"
  ADD COLUMN IF NOT EXISTS "scoreDetail"              JSONB,
  ADD COLUMN IF NOT EXISTS "scoreManual"              BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "langue"                   TEXT NOT NULL DEFAULT 'fr',
  ADD COLUMN IF NOT EXISTS "googleMapsUrl"            TEXT,
  ADD COLUMN IF NOT EXISTS "googleRating"             DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS "googleReviewCount"        INTEGER,
  ADD COLUMN IF NOT EXISTS "instagramHandle"          TEXT,
  ADD COLUMN IF NOT EXISTS "instagramFollowers"       INTEGER,
  ADD COLUMN IF NOT EXISTS "linkedinUrl"              TEXT,
  ADD COLUMN IF NOT EXISTS "facebookUrl"              TEXT,
  ADD COLUMN IF NOT EXISTS "pressArticles"            JSONB;

-- Contrainte unique sur nomEntreprise + ville pour upsert
ALTER TABLE "ProspectCandidat"
  DROP CONSTRAINT IF EXISTS "ProspectCandidat_nomEntreprise_ville_key";
ALTER TABLE "ProspectCandidat"
  ADD CONSTRAINT "ProspectCandidat_nomEntreprise_ville_key"
  UNIQUE ("nomEntreprise", "ville");

-- Nouvelle table PipelineJob
CREATE TABLE IF NOT EXISTS "PipelineJob" (
  "id"          TEXT NOT NULL,
  "query"       TEXT NOT NULL,
  "ville"       TEXT NOT NULL,
  "canton"      TEXT,
  "langue"      TEXT NOT NULL DEFAULT 'fr',
  "source"      TEXT NOT NULL DEFAULT 'google_maps',
  "status"      TEXT NOT NULL DEFAULT 'pending',
  "total"       INTEGER NOT NULL DEFAULT 0,
  "done"        INTEGER NOT NULL DEFAULT 0,
  "errors"      INTEGER NOT NULL DEFAULT 0,
  "startedAt"   TIMESTAMP(3),
  "finishedAt"  TIMESTAMP(3),
  "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PipelineJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PipelineJob_status_idx"    ON "PipelineJob"("status");
CREATE INDEX IF NOT EXISTS "PipelineJob_createdAt_idx" ON "PipelineJob"("createdAt" DESC);
