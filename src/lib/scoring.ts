import type { Prospect, ProjetDetecte } from "@/generated/prisma/client";

export function calculateScore(
  prospect: Prospect & { projets?: ProjetDetecte[] }
): number {
  let score = 0;

  // Taille equipe: +20 (>10), +10 (5-10), +5 (<5)
  if (prospect.tailleEquipe) {
    if (prospect.tailleEquipe > 10) score += 20;
    else if (prospect.tailleEquipe >= 5) score += 10;
    else score += 5;
  }

  // Specialisation residentiel luxe / hotellerie: +25
  const highValueSpecs = ["residentiel_luxe", "hotellerie"];
  if (
    prospect.specialisations.some((s) =>
      highValueSpecs.includes(s)
    )
  ) {
    score += 25;
  }

  // Projet detecte recent (<3 mois): +20
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  if (
    prospect.projets?.some(
      (p) => new Date(p.dateDetection) > threeMonthsAgo
    )
  ) {
    score += 20;
  }

  // Site web actif: +15
  if (prospect.siteWeb) {
    score += 15;
  }

  // Presence reseaux sociaux: +10
  if (prospect.instagram || prospect.linkedinEntreprise) {
    score += 10;
  }

  // Source haute qualite (SIA / FAO): +5
  const highQualitySources = ["sia", "fao"];
  if (highQualitySources.includes(prospect.source)) {
    score += 5;
  }

  // Proximite Lausanne / Riviera: +10
  const proximityVilles = [
    "lausanne",
    "pully",
    "lutry",
    "vevey",
    "montreux",
    "morges",
    "nyon",
    "renens",
    "prilly",
    "ecublens",
  ];
  if (
    prospect.ville &&
    proximityVilles.includes(prospect.ville.toLowerCase())
  ) {
    score += 10;
  }

  return Math.min(score, 100);
}

export function getScoreColor(score: number): string {
  if (score >= 70) return "text-green-400";
  if (score >= 40) return "text-yellow-400";
  return "text-zinc-500";
}

export function getScoreLabel(score: number): string {
  if (score >= 70) return "Excellent";
  if (score >= 40) return "Bon";
  return "A qualifier";
}
