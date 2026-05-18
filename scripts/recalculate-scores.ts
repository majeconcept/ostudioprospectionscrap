/**
 * ProspectVD — Recalcul de tous les scores en base (2 passes + percentile)
 *
 * Usage :
 *   npm run rescore
 *   npm run rescore -- --dry-run             → simulation sans écriture
 *   npm run rescore -- --type pme_tertiaire  → uniquement PME
 *   npm run rescore -- --limit 50            → max 50 prospects
 *   npm run rescore -- --absolute            → seuils absolus 75/50 au lieu de percentile
 *
 * Passe 1 : calcule le total de chaque prospect via calculateScoreDetail().
 * Passe 2 : calcule les seuils Tier A/B par PERCENTILE et PAR MODÈLE
 *           (prescripteur vs pme_tertiaire ont des distributions différentes),
 *           puis écrit scoreQualification + scoreDetail + tierQualification.
 *
 * Tier A = top 15% du modèle, Tier B = 15-50%, Tier C = reste.
 * Saute les prospects avec `scoreManual = true`.
 */

import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import {
  calculateScoreDetail,
  computePercentileThresholds,
  tierFromPercentile,
  type ScoreDetailJson,
  type ScoreTier,
} from "../src/lib/scoring";

function getArg(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  if (i < 0 || i === args.length - 1) return undefined;
  const next = args[i + 1];
  return next.startsWith("--") ? undefined : next;
}

function pct(n: number, total: number): string {
  if (total === 0) return "0%";
  return `${Math.round((n / total) * 100)}%`;
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const absolute = args.includes("--absolute");
  const typeFilter = getArg(args, "--type");
  const limitArg = getArg(args, "--limit");
  const limit = limitArg ? parseInt(limitArg, 10) : undefined;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL non défini. Lancer: vercel env pull .env.local");

  const adapter = new PrismaNeon({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  console.log("🎯 ProspectVD — Recalcul des scores (v2 — percentile)");
  console.log("=".repeat(60));
  if (dryRun) console.log("⚠️  DRY-RUN — aucune écriture en base");
  if (absolute) console.log("📐 Seuils ABSOLUS (75/50)");
  else console.log("📊 Seuils PERCENTILE (A=top 15%, B=top 50%) par modèle");
  if (typeFilter) console.log(`📂 Filtre type: ${typeFilter}`);
  if (limit) console.log(`🔢 Limit: ${limit}`);
  console.log();

  const where = typeFilter
    ? {
        type: typeFilter as
          | "architecte" | "decorateur" | "poseur" | "designer"
          | "agenceur" | "carreleur" | "pme_tertiaire",
      }
    : {};

  const prospects = await prisma.prospect.findMany({
    where,
    include: { projets: true },
    take: limit,
  });

  console.log(`Prospects à recalculer : ${prospects.length}\n`);

  // ─── Passe 1 : calcul des totaux ──────────────────────────────────────────
  type Row = {
    id: string;
    nom: string;
    manual: boolean;
    detail: ScoreDetailJson;
  };
  const rows: Row[] = [];
  let skipped = 0;

  for (const p of prospects) {
    if (p.scoreManual) {
      skipped++;
      continue;
    }
    rows.push({
      id: p.id,
      nom: p.nomEntreprise,
      manual: false,
      detail: calculateScoreDetail(p),
    });
  }

  // ─── Passe 2 : seuils par modèle ──────────────────────────────────────────
  const byModel = new Map<string, number[]>();
  for (const r of rows) {
    const arr = byModel.get(r.detail.model) ?? [];
    arr.push(r.detail.total);
    byModel.set(r.detail.model, arr);
  }

  const thresholds = new Map<string, ReturnType<typeof computePercentileThresholds>>();
  for (const [model, totals] of byModel) {
    const th = computePercentileThresholds(totals);
    thresholds.set(model, th);
    console.log(
      `📐 Modèle "${model}" (${th.count}) → seuil A≥${th.pA}, B≥${th.pB}`,
    );
  }
  console.log();

  const finalTier = (d: ScoreDetailJson): ScoreTier => {
    if (absolute) return d.tier; // tier absolu calculé dans scoring.ts
    const th = thresholds.get(d.model);
    return th ? tierFromPercentile(d.total, th) : d.tier;
  };

  // ─── Écriture ─────────────────────────────────────────────────────────────
  const stats = { A: 0, B: 0, C: 0, written: 0 };

  // tri par score décroissant pour un affichage utile
  rows.sort((a, b) => b.detail.total - a.detail.total);

  for (const r of rows) {
    const tier = finalTier(r.detail);
    if (tier === "A") stats.A++;
    else if (tier === "B") stats.B++;
    else stats.C++;

    const tag = tier === "A" ? "🟢" : tier === "B" ? "🟡" : "⚪";
    console.log(
      `${tag} ${r.nom.slice(0, 48).padEnd(48)} ` +
        `${r.detail.total.toString().padStart(3)}/100 [${tier}] (${r.detail.model})`,
    );

    if (!dryRun) {
      const detailWithTier = { ...r.detail, tier };
      await prisma.prospect.update({
        where: { id: r.id },
        data: {
          scoreQualification: r.detail.total,
          scoreDetail: detailWithTier as never,
          tierQualification: tier,
        },
      });
      stats.written++;
    }
  }

  const total = rows.length;
  console.log();
  console.log("=".repeat(60));
  console.log(`✅ Terminé`);
  console.log(`  Total       : ${total}`);
  console.log(`  Tier A      : ${stats.A} (${pct(stats.A, total)})`);
  console.log(`  Tier B      : ${stats.B} (${pct(stats.B, total)})`);
  console.log(`  Tier C      : ${stats.C} (${pct(stats.C, total)})`);
  console.log(`  Score manuel: ${skipped} (ignorés)`);
  console.log(`  Écrits      : ${stats.written}${dryRun ? " (dry-run)" : ""}`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("❌", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
