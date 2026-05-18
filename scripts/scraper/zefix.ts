/**
 * Scraper Zefix — Registre du Commerce Fédéral Suisse
 * Source: https://www.zefix.ch/ZefixREST/api/v1/
 *
 * Stratégie :
 * - Recherche par mots-clés ciblés (architecte, parquet, carrelage...)
 * - Filtre post-query par registerOfficeId=550 (Vaud unifié)
 * - Limite à MAX_VD_PER_TERM résultats VD par terme
 * - Déduplication par nom+ville avant insertion DB
 */

import "dotenv/config";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { calculateScoreDetail } from "../../src/lib/scoring";

// ─── Config ───────────────────────────────────────────────────────────────────

const VD_REGISTER_OFFICE_ID = 550;
const PAGE_SIZE = 50;
const DELAY_MS = 400;
const MAX_VD_PER_TERM = 200; // cap par terme
const MAX_RETRIES = 3;

const SEARCH_TARGETS: Array<{
  term: string;
  type: "architecte" | "decorateur" | "poseur";
  specialisations: string[];
}> = [
  // Architectes — termes larges présents dans les noms d'entreprises
  { term: "architectes",           type: "architecte", specialisations: [] },
  { term: "architecte",            type: "architecte", specialisations: [] },
  { term: "architecture",          type: "architecte", specialisations: [] },
  { term: "urbaniste",             type: "architecte", specialisations: [] },
  // Décorateurs / aménagement (termes sans accents pour éviter 404)
  { term: "decoration interieur",  type: "decorateur", specialisations: ["residentiel_luxe"] },
  { term: "amenagement interieur", type: "decorateur", specialisations: ["residentiel_luxe"] },
  { term: "design interieur",      type: "decorateur", specialisations: ["residentiel_luxe"] },
  { term: "luminaires",            type: "decorateur", specialisations: [] },
  // Poseurs sol
  { term: "parquet",               type: "poseur",     specialisations: [] },
  { term: "carrelage",             type: "poseur",     specialisations: [] },
  { term: "revetement sol",        type: "poseur",     specialisations: [] },
  { term: "carreleur",             type: "poseur",     specialisations: [] },
];

// ─── Types ────────────────────────────────────────────────────────────────────

interface ZefixFirm {
  name: string;
  uid: string;
  legalSeat: string;
  registerOfficeId: number;
  legalFormId: number;
}

interface ZefixResponse {
  list: ZefixFirm[];
  hasMoreResults: boolean;
  offset: number;
  maxEntries: number;
  maxOffset: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchPage(term: string, offset: number, attempt = 1): Promise<ZefixResponse> {
  try {
    const res = await fetch("https://www.zefix.ch/ZefixREST/api/v1/firm/search.json", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "ProspectVD/1.0",
      },
      body: JSON.stringify({
        name: term,
        maxEntries: PAGE_SIZE,
        languageKey: "fr",
        activeOnly: true,
        offset,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json() as Promise<ZefixResponse>;
  } catch (err) {
    if (attempt < MAX_RETRIES) {
      await sleep(DELAY_MS * attempt * 2);
      return fetchPage(term, offset, attempt + 1);
    }
    throw err;
  }
}

async function fetchVDFirms(term: string): Promise<ZefixFirm[]> {
  const vdFirms: ZefixFirm[] = [];
  let offset = 0;

  while (vdFirms.length < MAX_VD_PER_TERM) {
    const page = await fetchPage(term, offset);
    const vd = page.list.filter((f) => f.registerOfficeId === VD_REGISTER_OFFICE_ID);
    vdFirms.push(...vd);

    process.stdout.write(
      `  page ${Math.floor(offset / PAGE_SIZE) + 1}: +${vd.length} VD → ${vdFirms.length}/${MAX_VD_PER_TERM}\r`
    );

    if (!page.hasMoreResults || offset >= page.maxOffset) break;
    offset += PAGE_SIZE;
    await sleep(DELAY_MS);
  }

  return vdFirms.slice(0, MAX_VD_PER_TERM);
}

function detectType(
  name: string,
  baseType: "architecte" | "decorateur" | "poseur"
): "architecte" | "decorateur" | "poseur" {
  const n = name.toLowerCase();
  if (n.includes("architecte") || n.includes("architecture")) return "architecte";
  if (n.includes("décorateur") || n.includes("decorateur") || n.includes("interior") || n.includes("aménagement"))
    return "decorateur";
  if (n.includes("parquet") || n.includes("carrelage") || n.includes("revêtement") || n.includes("pose"))
    return "poseur";
  return baseType;
}

function detectSpecs(name: string, base: string[]): string[] {
  const n = name.toLowerCase();
  const specs = [...base];
  if ((n.includes("hôtel") || n.includes("hotel")) && !specs.includes("hotellerie"))
    specs.push("hotellerie");
  if ((n.includes("luxe") || n.includes("luxury")) && !specs.includes("residentiel_luxe"))
    specs.push("residentiel_luxe");
  if ((n.includes("rénovation") || n.includes("renovation")) && !specs.includes("renovation"))
    specs.push("renovation");
  return specs;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL non défini. Lancer: vercel env pull .env.local");

  const adapter = new PrismaNeon({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });

  console.log("🔍 ProspectVD — Scraper Zefix (Canton de Vaud)");
  console.log("=".repeat(50));
  console.log(`Office VD: ${VD_REGISTER_OFFICE_ID} | Max/terme: ${MAX_VD_PER_TERM} | Termes: ${SEARCH_TARGETS.length}`);

  const existing = await prisma.prospect.count();
  console.log(`Prospects déjà en DB: ${existing}\n`);

  // ── Créer le ScrapeRun ──────────────────────────────────────────────────────
  const run = await prisma.scrapeRun.create({
    data: { source: "zefix", canton: "VD", statut: "en_cours" },
  });

  const seenUids = new Set<string>();
  let totalInserted = 0;
  let totalSkipped = 0;
  const erreurs: string[] = [];

  try {
    for (const target of SEARCH_TARGETS) {
      console.log(`\n📂 "${target.term}" → ${target.type}`);

      let firms: ZefixFirm[];
      try {
        firms = await fetchVDFirms(target.term);
      } catch (err) {
        const msg = `terme "${target.term}": ${err}`;
        console.error(`  ⚠️  Erreur réseau, terme ignoré: ${err}`);
        erreurs.push(msg);
        continue;
      }

      console.log(`  → ${firms.length} entreprises VD`);

      for (const firm of firms) {
        if (seenUids.has(firm.uid)) { totalSkipped++; continue; }
        seenUids.add(firm.uid);

        const dup = await prisma.prospect.findFirst({
          where: {
            nomEntreprise: { equals: firm.name, mode: "insensitive" },
            ville: { equals: firm.legalSeat, mode: "insensitive" },
          },
          select: { id: true },
        });
        if (dup) { totalSkipped++; continue; }

        const type = detectType(firm.name, target.type);
        const specs = detectSpecs(firm.name, target.specialisations);

        const created = await prisma.prospect.create({
          data: {
            nomEntreprise: firm.name,
            type,
            ville: firm.legalSeat,
            canton: "VD",
            source: "local_ch",
            specialisations: specs as any[],
            score: 0,
            uid: firm.uid,
          },
        });

        const d = calculateScoreDetail(created);
        await prisma.prospect.update({
          where: { id: created.id },
          data: {
            score: d.total,
            scoreQualification: d.total,
            scoreDetail: d as never,
            tierQualification: d.tier,
          },
        });

        totalInserted++;
        if (totalInserted % 25 === 0) process.stdout.write(`  ✓ ${totalInserted} insérés...\r`);
      }
    }

    const finalCount = await prisma.prospect.count();

    // ── Clôturer le run ────────────────────────────────────────────────────────
    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: {
        finLe: new Date(),
        nbTrouves: totalInserted + totalSkipped,
        nbNouveau: totalInserted,
        nbDoublons: totalSkipped,
        statut: "termine",
        erreurs: erreurs.length > 0 ? erreurs : undefined,
      },
    });

    console.log("\n\n" + "=".repeat(50));
    console.log(`✅ Terminé!`);
    console.log(`   Insérés  : ${totalInserted}`);
    console.log(`   Ignorés  : ${totalSkipped} (doublons)`);
    console.log(`   Total DB : ${finalCount}`);

  } catch (err) {
    await prisma.scrapeRun.update({
      where: { id: run.id },
      data: {
        finLe: new Date(),
        nbTrouves: totalInserted + totalSkipped,
        nbNouveau: totalInserted,
        nbDoublons: totalSkipped,
        statut: "erreur",
        erreurs: [String(err), ...erreurs],
      },
    });
    throw err;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("❌", err.message ?? err);
  process.exit(1);
});
