/**
 * ProspectVD — Backfill Google Places API
 *
 * Enrichit les prospects existants avec googleRating, googleReviewCount,
 * googleMapsUrl + complète siteWeb / téléphone si manquants.
 *
 * Usage :
 *   npm run enrich-places                          → tous les prospects sans googleRating
 *   npm run enrich-places -- --dry-run             → simulation, aucune écriture
 *   npm run enrich-places -- --all                 → tous, même ceux déjà enrichis
 *   npm run enrich-places -- --limit 50            → max 50
 *   npm run enrich-places -- --canton VD           → filtre canton
 *   npm run enrich-places -- --tier A              → uniquement tier A
 *
 * Coût estimé : ~0.022 USD / prospect (1 search + 1 details, Pro tier)
 *   → 100 prospects = ~2 USD = ~1.8 CHF
 *   → 500 prospects = ~10 USD = ~9 CHF
 *
 * Important : utiliser --dry-run pour valider la cible avant un gros run.
 */

import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { enrichWithPlaces } from "../src/lib/places";

const DELAY_MS = 200; // rate limit doux

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function getArg(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0 || i === args.length - 1) return undefined;
  const next = args[i + 1];
  return next.startsWith("--") ? undefined : next;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const all = args.includes("--all");
  const limit = parseInt(getArg(args, "--limit") ?? "200", 10);
  const canton = getArg(args, "--canton");
  const tier = getArg(args, "--tier");

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL non défini");
  if (!process.env.GOOGLE_PLACES_API_KEY) {
    throw new Error("GOOGLE_PLACES_API_KEY non défini dans .env.local");
  }

  const adapter = new PrismaNeon({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  console.log("🌐 ProspectVD — Backfill Google Places API");
  console.log("=".repeat(60));
  if (dryRun) console.log("⚠️  DRY-RUN — aucune écriture en base");
  if (canton) console.log(`📍 Filtre canton: ${canton}`);
  if (tier) console.log(`🎯 Filtre tier: ${tier}`);
  console.log(`📊 Limit: ${limit}`);
  console.log();

  const where: Record<string, unknown> = {};
  if (canton) where.canton = canton;
  if (tier) where.tierQualification = tier;
  if (!all) where.googleRating = null;

  const prospects = await prisma.prospect.findMany({
    where,
    take: limit,
    orderBy: [{ scoreQualification: "desc" }, { creeLe: "desc" }],
    select: {
      id: true,
      nomEntreprise: true,
      ville: true,
      adresse: true,
      langue: true,
      telephone: true,
      siteWeb: true,
      googleRating: true,
    },
  });

  console.log(`Prospects à enrichir : ${prospects.length}\n`);

  const stats = {
    total: prospects.length,
    found: 0,
    notFound: 0,
    errors: 0,
    rated: 0,
    sitesAdded: 0,
    phonesAdded: 0,
  };

  for (let i = 0; i < prospects.length; i++) {
    const p = prospects[i];
    const prefix = `[${(i + 1).toString().padStart(3)}/${prospects.length}]`;
    const name = p.nomEntreprise.slice(0, 45).padEnd(45);

    try {
      const result = await enrichWithPlaces({
        nomEntreprise: p.nomEntreprise,
        ville: p.ville,
        adresse: p.adresse,
        langue: p.langue,
      });

      if (!result.found) {
        console.log(`${prefix} ${name} ✗ pas de match (conf=${result.matchConfidence?.toFixed(2) ?? "0"})`);
        stats.notFound++;
      } else {
        const bits: string[] = [];
        if (result.googleRating != null) {
          bits.push(`★${result.googleRating} (${result.googleReviewCount ?? 0})`);
          stats.rated++;
        }
        const willAddSite = result.siteWeb && !p.siteWeb;
        const willAddPhone = result.telephone && !p.telephone;
        if (willAddSite) bits.push("+web");
        if (willAddPhone) bits.push("+tel");

        console.log(`${prefix} ${name} ✓ ${bits.join(" ")}`);
        stats.found++;
        if (willAddSite) stats.sitesAdded++;
        if (willAddPhone) stats.phonesAdded++;

        if (!dryRun) {
          const updateData: Record<string, unknown> = {
            googleMapsUrl: result.googleMapsUrl,
            googleRating: result.googleRating,
            googleReviewCount: result.googleReviewCount,
            lastEnrichedPipelineAt: new Date(),
          };
          if (willAddSite) updateData.siteWeb = result.siteWeb;
          if (willAddPhone) updateData.telephone = result.telephone;

          await prisma.prospect.update({
            where: { id: p.id },
            data: updateData,
          });
        }
      }
    } catch (err) {
      console.log(`${prefix} ${name} ⚠️  erreur: ${err instanceof Error ? err.message.slice(0, 80) : String(err)}`);
      stats.errors++;
    }

    if (i < prospects.length - 1) await sleep(DELAY_MS);
  }

  console.log();
  console.log("=".repeat(60));
  console.log(`✅ Terminé`);
  console.log(`  Trouvés        : ${stats.found} / ${stats.total}`);
  console.log(`  Pas de match   : ${stats.notFound}`);
  console.log(`  Erreurs        : ${stats.errors}`);
  console.log(`  Avec rating ★  : ${stats.rated}`);
  console.log(`  Sites ajoutés  : ${stats.sitesAdded}`);
  console.log(`  Tél. ajoutés   : ${stats.phonesAdded}`);
  const cost = stats.found * 0.022;
  console.log(`  Coût estimé    : ~${cost.toFixed(2)} USD`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("❌", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
