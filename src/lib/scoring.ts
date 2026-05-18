/**
 * ProspectVD — Scoring v2
 *
 * Deux modèles distincts selon le type de prospect :
 *  - Modèle A "prescripteur"   → architecte, decorateur, designer, agenceur, carreleur, poseur
 *  - Modèle B "pme_tertiaire"  → PME tertiaires pour vente directe SEDUS
 *
 * Score 0-100 stocké dans `Prospect.scoreQualification`.
 * Détail (catégories, points, raisons) sérialisé dans `Prospect.scoreDetail` (Json).
 * Tier ("A" / "B" / "C") miroir stocké dans `Prospect.tierQualification` pour filtrage rapide.
 *
 * Seuils :
 *  - Tier A ≥ 75 → push automatique vers Odoo CRM, prospection prioritaire
 *  - Tier B 50-74 → séquence email standard, relance normale
 *  - Tier C < 50 → nurturing passif, requalification dans 3 mois
 */

import type {
  Prospect,
  ProjetDetecte,
  Specialisation,
} from "@/generated/prisma/client";

// ─── Types publics ───────────────────────────────────────────────────────────

export type ScoreTier = "A" | "B" | "C";

export type ScoreModel = "prescripteur" | "pme_tertiaire";

export interface ScoreCategoryDetail {
  name: string;
  max: number;
  earned: number;
  reasons: string[];
}

export interface ScoreDetailJson {
  model: ScoreModel;
  total: number;
  tier: ScoreTier;
  categories: ScoreCategoryDetail[];
  computedAt: string; // ISO 8601
}

export type ProspectForScoring = Prospect & {
  projets?: ProjetDetecte[];
};

// ─── Constantes géographiques SR ─────────────────────────────────────────────

const LAUSANNE_GENEVE_CENTRE = ["lausanne", "geneve", "genève"];

const BANLIEUES_LEMANIQUES = [
  // arc Lausannois
  "pully", "lutry", "renens", "prilly", "ecublens", "chavannes",
  "epalinges", "le mont-sur-lausanne", "crissier",
  // Riviera
  "vevey", "montreux", "la tour-de-peilz", "clarens",
  // Nord vaudois lémanique
  "morges", "nyon", "rolle", "gland",
  // Genève couronne
  "carouge", "lancy", "vernier", "meyrin", "onex", "thonex",
  "plan-les-ouates", "chêne-bougeries", "chêne-bourg",
];

const VD_GE_REGIONAL = ["VD", "GE"];
const AUTRES_ROMAND = ["FR", "NE", "VS", "JU"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function lower(s: string | null | undefined): string {
  return (s ?? "").toLowerCase().trim();
}

function isLausanneGeneveCentre(ville: string | null): boolean {
  return LAUSANNE_GENEVE_CENTRE.includes(lower(ville));
}

function isBanlieueLemanique(ville: string | null): boolean {
  return BANLIEUES_LEMANIQUES.includes(lower(ville));
}

function tierFromTotal(total: number): ScoreTier {
  if (total >= 75) return "A";
  if (total >= 50) return "B";
  return "C";
}

// ─── Tiering par percentile (s'adapte à la distribution réelle) ──────────────

export interface PercentileThresholds {
  /** Score minimum pour Tier A (top 15%) */
  pA: number;
  /** Score minimum pour Tier B (top 50%) */
  pB: number;
  count: number;
}

/**
 * Calcule les seuils Tier A/B à partir de la distribution réelle des scores.
 * Tier A = top 15%, Tier B = 15-50%, Tier C = reste.
 *
 * Robuste face à des données pauvres : au lieu de seuils absolus (75/50)
 * inatteignables, on classe relativement aux autres prospects du même modèle.
 */
export function computePercentileThresholds(totals: number[]): PercentileThresholds {
  if (totals.length === 0) return { pA: Infinity, pB: Infinity, count: 0 };
  const sorted = [...totals].sort((a, b) => a - b);
  const at = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  return {
    pA: at(0.85), // top 15%
    pB: at(0.5), // top 50%
    count: sorted.length,
  };
}

export function tierFromPercentile(
  total: number,
  th: PercentileThresholds,
): ScoreTier {
  if (total >= th.pA) return "A";
  if (total >= th.pB) return "B";
  return "C";
}

function sumCategories(categories: ScoreCategoryDetail[]): number {
  return categories.reduce((s, c) => s + c.earned, 0);
}

// ─── Inférence de profil depuis le nom d'entreprise ──────────────────────────

interface ProfileInference {
  points: number; // sur 25
  reason: string;
}

/**
 * Les prospects Zefix n'ont pas de `specialisations` taguées.
 * On infère le profil ostudio depuis le nom légal/commercial.
 *
 * Logique de priorité (du plus fort au plus faible signal pour ostudio) :
 *  - Décoration / architecture d'intérieur / agencement → cible premium habitat (25)
 *  - Luxe / prestige explicite → premium (25)
 *  - Tertiaire / corporate → profil bureau SEDUS (20)
 *  - Cabinet d'architecture générique (SIA / EPF / atelier) → mixte (18)
 *  - Poseur sol (carrelage / parquet / revêtement) → canal indirect (10)
 *  - Paysagiste / paysage / jardin → hors cible ostudio (5)
 */
function inferProfileFromName(
  nom: string,
  specs: Specialisation[],
  type: ProspectForScoring["type"],
): ProfileInference {
  const n = nom.toLowerCase();

  const has = (...kw: string[]) => kw.some((k) => n.includes(k));

  // Signaux explicites via specialisations (prioritaires si présents)
  if (specs.includes("residentiel_luxe") || specs.includes("hotellerie")) {
    return { points: 25, reason: "Profil 1 premium (specialisation taguée) (+25)" };
  }

  // Hors cible : paysagistes (ostudio ne vend rien pour eux)
  if (has("paysagiste", "paysage", "jardin", "horticole")) {
    return { points: 5, reason: "Hors cible ostudio — paysagiste (+5)" };
  }

  // Cible premium parfaite : décoration / architecture d'intérieur / agencement
  if (
    has(
      "décoration d'intérieur",
      "decoration d'interieur",
      "architecture d'intérieur",
      "architecture d'interieur",
      "design d'intérieur",
      "design d'interieur",
      "décorateur",
      "decorateur",
      "agencement",
      "ensemblier",
      "architecte d'intérieur",
      "architecte d'interieur",
      "intérieur",
      "interieur",
    )
  ) {
    return { points: 25, reason: "Profil 1 premium habitat — déco/archi intérieur (nom) (+25)" };
  }

  // Luxe / prestige explicite
  if (has("luxe", "luxury", "prestige", "haut de gamme", "exclusif")) {
    return { points: 25, reason: "Profil 1 premium — luxe/prestige (nom) (+25)" };
  }

  // Tertiaire / corporate (cible SEDUS via prescription)
  if (has("tertiaire", "corporate", "workspace", "espace de travail", "bureaux")) {
    return { points: 20, reason: "Profil 2 tertiaire (nom) (+20)" };
  }

  // Poseur sol — canal indirect (achète chez ostudio mais pas prescripteur premium)
  if (has("carrelage", "carreleur", "parquet", "revêtement", "revetement", "chape", "sols", "sol ")) {
    return { points: 10, reason: "Poseur sol — canal indirect (nom) (+10)" };
  }

  // Cabinet d'architecture générique (peut prescrire)
  if (has("architecte", "architecture", "atelier", "sia", "epfl", "epf")) {
    return { points: 18, reason: "Profil 3 mixte — cabinet d'architecture (+18)" };
  }

  // Décorateur / designer par type
  if (type === "designer" || type === "decorateur") {
    return { points: 18, reason: "Profil 4 déco/designer (type) (+18)" };
  }

  // Spécialisations secondaires
  if (specs.includes("bureaux")) {
    return { points: 20, reason: "Profil 2 tertiaire (specialisation) (+20)" };
  }
  if (specs.includes("commercial") || specs.includes("public")) {
    return { points: 15, reason: "Profil 5 volumes/commercial (+15)" };
  }

  return { points: 12, reason: "Profil indéterminé — défaut (+12)" };
}

// ─── Modèle A — Prescripteurs ────────────────────────────────────────────────

function scorePrescripteur(p: ProspectForScoring): ScoreDetailJson {
  const categories: ScoreCategoryDetail[] = [];
  const specs: Specialisation[] = p.specialisations ?? [];

  // 1. Match profil ostudio (max 25) — inféré du nom si pas de specialisation
  {
    const inf = inferProfileFromName(p.nomEntreprise, specs, p.type);
    categories.push({
      name: "Match profil ostudio",
      max: 25,
      earned: inf.points,
      reasons: [inf.reason],
    });
  }

  // 2. Signaux d'activité récente (max 25)
  {
    let pts = 0;
    const reasons: string[] = [];
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
    const hasRecentProject = (p.projets ?? []).some(
      (proj) => new Date(proj.dateDetection) > threeMonthsAgo,
    );
    if (hasRecentProject) {
      pts += 15;
      reasons.push("Projet détecté <3 mois (+15)");
    }
    if (p.siteWeb) {
      pts += 5;
      reasons.push("Site web actif (+5)");
    }
    if (p.instagramFollowers && p.instagramFollowers >= 500) {
      pts += 3;
      reasons.push(`Instagram ${p.instagramFollowers} followers (+3)`);
    }
    if (p.linkedinEntreprise || p.linkedinUrl) {
      pts += 2;
      reasons.push("LinkedIn entreprise (+2)");
    }
    categories.push({ name: "Activité récente", max: 25, earned: pts, reasons });
  }

  // 3. Avis Google (max 15)
  {
    let pts = 0;
    const reasons: string[] = [];
    const rating = p.googleRating;
    const reviewCount = p.googleReviewCount ?? 0;
    if (rating != null && rating >= 4.5 && reviewCount >= 10) {
      pts = 15;
      reasons.push(`Rating ${rating}★ / ${reviewCount} avis (+15)`);
    } else if (rating != null && rating >= 4.0 && reviewCount >= 5) {
      pts = 10;
      reasons.push(`Rating ${rating}★ / ${reviewCount} avis (+10)`);
    } else if (rating != null && rating >= 3.5) {
      pts = 5;
      reasons.push(`Rating ${rating}★ (+5)`);
    } else if (rating == null) {
      reasons.push("Pas d'avis Google récupéré");
    } else {
      reasons.push(`Rating ${rating}★ insuffisant`);
    }
    categories.push({ name: "Avis Google", max: 15, earned: pts, reasons });
  }

  // 4. Accessibilité contact (max 20)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (p.email) {
      pts += 8;
      reasons.push("Email (+8)");
    }
    if (p.telephone) {
      pts += 5;
      reasons.push("Téléphone (+5)");
    }
    if (p.linkedinUrl) {
      pts += 4;
      reasons.push("LinkedIn dirigeant (+4)");
    }
    if (p.adresse && p.codePostal) {
      pts += 3;
      reasons.push("Adresse complète (+3)");
    }
    categories.push({ name: "Accessibilité contact", max: 20, earned: pts, reasons });
  }

  // 5. Géographie (max 10)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (isLausanneGeneveCentre(p.ville)) {
      pts = 10;
      reasons.push("Lausanne / Genève centre (+10)");
    } else if (isBanlieueLemanique(p.ville)) {
      pts = 8;
      reasons.push("Banlieue lémanique (+8)");
    } else if (VD_GE_REGIONAL.includes(p.canton)) {
      pts = 6;
      reasons.push(`${p.canton} régional (+6)`);
    } else if (AUTRES_ROMAND.includes(p.canton)) {
      pts = 3;
      reasons.push(`${p.canton} romand (+3)`);
    } else {
      reasons.push("Hors Suisse romande");
    }
    categories.push({ name: "Géographie", max: 10, earned: pts, reasons });
  }

  // 6. Taille cabinet (max 5)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (p.tailleEquipe != null) {
      if (p.tailleEquipe >= 3 && p.tailleEquipe <= 15) {
        pts = 5;
        reasons.push(`Équipe ${p.tailleEquipe} pers. (sweet spot +5)`);
      } else if (p.tailleEquipe < 3) {
        pts = 3;
        reasons.push(`Équipe ${p.tailleEquipe} pers. (+3)`);
      } else if (p.tailleEquipe <= 30) {
        pts = 3;
        reasons.push(`Équipe ${p.tailleEquipe} pers. (+3)`);
      } else {
        pts = 1;
        reasons.push(`Équipe ${p.tailleEquipe} pers. (cabinet trop gros +1)`);
      }
    } else {
      reasons.push("Taille équipe inconnue");
    }
    categories.push({ name: "Taille cabinet", max: 5, earned: pts, reasons });
  }

  const total = sumCategories(categories);
  return {
    model: "prescripteur",
    total,
    tier: tierFromTotal(total),
    categories,
    computedAt: new Date().toISOString(),
  };
}

// ─── Modèle B — PME tertiaire (SEDUS) ────────────────────────────────────────

function scorePmeTertiaire(p: ProspectForScoring): ScoreDetailJson {
  const categories: ScoreCategoryDetail[] = [];
  const specs: Specialisation[] = p.specialisations ?? [];

  // 1. Signal d'achat (max 40) — le plus pondéré
  {
    let pts = 0;
    const reasons: string[] = [];
    switch (p.signalAchat) {
      case "demenagement":
        pts = 40;
        reasons.push("Déménagement annoncé (+40)");
        break;
      case "permis_construire":
        pts = 35;
        reasons.push("Permis construire commercial (+35)");
        break;
      case "levee_fonds":
        pts = 30;
        reasons.push("Levée de fonds <12 mois (+30)");
        break;
      case "recommandation":
        pts = 25;
        reasons.push("Recommandation interne (+25)");
        break;
      case "croissance_effectif":
        pts = 20;
        reasons.push("Croissance effectif >20% / 90j (+20)");
        break;
      case "aucun":
      case null:
      case undefined:
      default:
        reasons.push("Aucun signal d'achat identifié");
    }
    categories.push({ name: "Signal d'achat", max: 40, earned: pts, reasons });
  }

  // 2. Secteur prioritaire (max 20)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (specs.includes("avocats_notaires") || specs.includes("fiduciaire")) {
      pts = 20;
      reasons.push("Avocats / fiduciaire (+20)");
    } else if (
      specs.includes("fintech") ||
      specs.includes("biotech") ||
      specs.includes("conseil")
    ) {
      pts = 18;
      reasons.push("Fintech / biotech / conseil (+18)");
    } else if (specs.includes("agence_com")) {
      pts = 15;
      reasons.push("Agence communication (+15)");
    } else if (specs.includes("bureaux") || specs.includes("commercial")) {
      pts = 8;
      reasons.push("Autre tertiaire (+8)");
    } else {
      pts = 3;
      reasons.push("Secteur non prioritaire (+3)");
    }
    categories.push({ name: "Secteur prioritaire", max: 20, earned: pts, reasons });
  }

  // 3. Taille (max 15)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (p.tailleEquipe != null) {
      if (p.tailleEquipe >= 50 && p.tailleEquipe <= 150) {
        pts = 15;
        reasons.push(`${p.tailleEquipe} employés (sweet spot +15)`);
      } else if (p.tailleEquipe >= 20 && p.tailleEquipe < 50) {
        pts = 12;
        reasons.push(`${p.tailleEquipe} employés (+12)`);
      } else if (p.tailleEquipe > 150 && p.tailleEquipe <= 250) {
        pts = 10;
        reasons.push(`${p.tailleEquipe} employés (+10)`);
      } else {
        pts = 3;
        reasons.push(`${p.tailleEquipe} employés (hors cible +3)`);
      }
    } else {
      reasons.push("Taille équipe inconnue");
    }
    categories.push({ name: "Taille", max: 15, earned: pts, reasons });
  }

  // 4. Géographie (max 15)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (isLausanneGeneveCentre(p.ville)) {
      pts = 15;
      reasons.push("Lausanne / Genève centre (+15)");
    } else if (isBanlieueLemanique(p.ville)) {
      pts = 12;
      reasons.push("Banlieue lémanique (+12)");
    } else if (VD_GE_REGIONAL.includes(p.canton)) {
      pts = 8;
      reasons.push(`${p.canton} régional (+8)`);
    } else if (AUTRES_ROMAND.includes(p.canton)) {
      pts = 5;
      reasons.push(`${p.canton} romand (+5)`);
    } else {
      reasons.push("Hors Suisse romande");
    }
    categories.push({ name: "Géographie", max: 15, earned: pts, reasons });
  }

  // 5. Accessibilité décideur (max 10)
  {
    let pts = 0;
    const reasons: string[] = [];
    if (p.email) {
      pts += 5;
      reasons.push("Email entreprise (+5)");
    }
    if (p.linkedinEntreprise || p.linkedinUrl) {
      pts += 5;
      reasons.push("LinkedIn (+5)");
    }
    categories.push({ name: "Accessibilité décideur", max: 10, earned: pts, reasons });
  }

  const total = sumCategories(categories);
  return {
    model: "pme_tertiaire",
    total,
    tier: tierFromTotal(total),
    categories,
    computedAt: new Date().toISOString(),
  };
}

// ─── Points d'entrée publics ─────────────────────────────────────────────────

/**
 * Calcule le score complet d'un prospect (modèle A ou B selon `type`)
 * et retourne le détail à stocker dans `scoreDetail` (Json).
 *
 * - `total` (0-100) → à copier dans `scoreQualification`
 * - `tier` ("A"/"B"/"C") → à copier dans `tierQualification`
 */
export function calculateScoreDetail(p: ProspectForScoring): ScoreDetailJson {
  if (p.type === "pme_tertiaire") {
    return scorePmeTertiaire(p);
  }
  return scorePrescripteur(p);
}

/**
 * Variante "legacy" qui retourne juste le total entier.
 * Conservée pour compat avec `scripts/scraper/zefix.ts` et autres anciens usages.
 */
export function calculateScore(p: ProspectForScoring): number {
  return calculateScoreDetail(p).total;
}

// ─── Helpers UI ──────────────────────────────────────────────────────────────

export function getScoreColor(score: number): string {
  if (score >= 75) return "text-green-400";
  if (score >= 50) return "text-yellow-400";
  return "text-zinc-500";
}

export function getScoreLabel(score: number): string {
  if (score >= 75) return "Tier A — Prioritaire";
  if (score >= 50) return "Tier B — Standard";
  return "Tier C — Nurturing";
}

export function getTierColor(tier: ScoreTier): string {
  if (tier === "A") return "text-green-400";
  if (tier === "B") return "text-yellow-400";
  return "text-zinc-500";
}

export function getTierLabel(tier: ScoreTier): string {
  if (tier === "A") return "A — Prioritaire";
  if (tier === "B") return "B — Standard";
  return "C — Nurturing";
}
