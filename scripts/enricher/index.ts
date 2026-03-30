/**
 * ProspectVD — Script CLI d'enrichissement
 *
 * Usage :
 *   npm run enrich                    → tous les prospects incomplets
 *   npm run enrich -- --id <cuid>     → un seul prospect
 *   npm run enrich -- --limit 20      → max 20 prospects
 */

import "dotenv/config";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { enrichOne } from "../../src/lib/enrich";

const DELAY_BETWEEN = 800;
function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL non défini");

  const adapter = new PrismaNeon({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  const args = process.argv.slice(2);
  const idArg = args.find((_, i) => args[i - 1] === "--id");
  const limitArg = args.find((_, i) => args[i - 1] === "--limit");
  const limit = limitArg ? parseInt(limitArg, 10) : 500;

  console.log("🔍 ProspectVD — Enrichisseur");
  console.log("=".repeat(50));

  const prospects = await prisma.prospect.findMany({
    where: idArg
      ? { id: idArg }
      : { OR: [{ telephone: null }, { email: null }, { adresse: null }, { siteWeb: null }] },
    take: limit,
    orderBy: { score: "desc" },
    select: {
      id: true, nomEntreprise: true, ville: true, adresse: true,
      codePostal: true, telephone: true, email: true, siteWeb: true,
      instagram: true, linkedinEntreprise: true, source: true,
      tailleEquipe: true, anneeCreation: true, uid: true,
    },
  });

  console.log(`Prospects à enrichir : ${prospects.length}\n`);

  let totalUpdated = 0;

  for (let i = 0; i < prospects.length; i++) {
    const p = prospects[i];
    process.stdout.write(`[${i + 1}/${prospects.length}] ${p.nomEntreprise.slice(0, 50).padEnd(50)} `);

    const { updated, fields } = await enrichOne(p, prisma);

    if (updated > 0) {
      totalUpdated++;
      process.stdout.write(`✓ ${fields.join(", ")}\n`);
    } else {
      process.stdout.write(`— rien trouvé\n`);
    }

    if (i < prospects.length - 1) await sleep(DELAY_BETWEEN);
  }

  console.log("\n" + "=".repeat(50));
  console.log(`✅ Terminé — ${totalUpdated}/${prospects.length} enrichis`);

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("❌", err.message ?? err);
  process.exit(1);
});
