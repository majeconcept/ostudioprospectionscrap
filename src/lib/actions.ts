"use server";

import { prisma } from "@/lib/db";
import { calculateScore } from "@/lib/scoring";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  type ProspectType,
  type PipelineStatus,
  type Specialisation,
  type ProspectSource,
} from "@/generated/prisma/client";
import { PIPELINE_STATUS_ORDER } from "@/lib/constants";

// ---------------------------------------------------------------------------
// getProspects
// ---------------------------------------------------------------------------
export async function getProspects(filters?: {
  type?: string;
  statutPipeline?: string;
  q?: string;
}) {
  const where: Record<string, unknown> = {};

  if (filters?.type && filters.type !== "all") {
    where.type = filters.type as ProspectType;
  }
  if (filters?.statutPipeline && filters.statutPipeline !== "all") {
    where.statutPipeline = filters.statutPipeline as PipelineStatus;
  }
  if (filters?.q) {
    where.OR = [
      { nomEntreprise: { contains: filters.q, mode: "insensitive" } },
      { ville: { contains: filters.q, mode: "insensitive" } },
      { email: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  return prisma.prospect.findMany({
    where,
    include: {
      _count: {
        select: { contacts: true, notes: true, projets: true },
      },
    },
    orderBy: { score: "desc" },
  });
}

// ---------------------------------------------------------------------------
// getProspect
// ---------------------------------------------------------------------------
export async function getProspect(id: string) {
  return prisma.prospect.findUnique({
    where: { id },
    include: {
      contacts: true,
      notes: { orderBy: { creeLe: "desc" } },
      projets: true,
    },
  });
}

// ---------------------------------------------------------------------------
// createProspect
// ---------------------------------------------------------------------------
export async function createProspect(formData: FormData) {
  const specialisations = formData.getAll("specialisations") as Specialisation[];
  const tailleRaw = formData.get("tailleEquipe") as string;
  const anneeRaw = formData.get("anneeCreation") as string;

  const prospect = await prisma.prospect.create({
    data: {
      nomEntreprise: formData.get("nomEntreprise") as string,
      type: formData.get("type") as ProspectType,
      ville: (formData.get("ville") as string) || null,
      codePostal: (formData.get("codePostal") as string) || null,
      adresse: (formData.get("adresse") as string) || null,
      siteWeb: (formData.get("siteWeb") as string) || null,
      instagram: (formData.get("instagram") as string) || null,
      linkedinEntreprise: (formData.get("linkedinEntreprise") as string) || null,
      telephone: (formData.get("telephone") as string) || null,
      email: (formData.get("email") as string) || null,
      tailleEquipe: tailleRaw ? parseInt(tailleRaw, 10) : null,
      anneeCreation: anneeRaw ? parseInt(anneeRaw, 10) : null,
      specialisations,
      source: (formData.get("source") as ProspectSource) || "manual",
    },
  });

  const score = calculateScore(prospect);
  await prisma.prospect.update({
    where: { id: prospect.id },
    data: { score },
  });

  redirect(`/prospects/${prospect.id}`);
}

// ---------------------------------------------------------------------------
// updateProspectStatus
// ---------------------------------------------------------------------------
export async function updateProspectStatus(id: string, status: PipelineStatus) {
  await prisma.prospect.update({
    where: { id },
    data: { statutPipeline: status },
  });
  revalidatePath("/prospects");
  revalidatePath("/pipeline");
}

// ---------------------------------------------------------------------------
// addNote
// ---------------------------------------------------------------------------
export async function addNote(prospectId: string, formData: FormData) {
  await prisma.note.create({
    data: {
      contenu: formData.get("contenu") as string,
      type: (formData.get("type") as string) || "note",
      prospectId,
    },
  });
  revalidatePath(`/prospects/${prospectId}`);
}

// ---------------------------------------------------------------------------
// deleteProspect
// ---------------------------------------------------------------------------
export async function deleteProspect(id: string) {
  await prisma.prospect.delete({ where: { id } });
  redirect("/prospects");
}

// ---------------------------------------------------------------------------
// getDashboardStats
// ---------------------------------------------------------------------------
export async function getDashboardStats() {
  const [
    total,
    byType,
    byStatus,
    avgScore,
    recentProspects,
    recentProjets,
  ] = await Promise.all([
    prisma.prospect.count(),
    prisma.prospect.groupBy({ by: ["type"], _count: true }),
    prisma.prospect.groupBy({ by: ["statutPipeline"], _count: true }),
    prisma.prospect.aggregate({ _avg: { score: true } }),
    prisma.prospect.findMany({
      orderBy: { creeLe: "desc" },
      take: 5,
    }),
    prisma.projetDetecte.findMany({
      orderBy: { dateDetection: "desc" },
      take: 5,
      include: { prospect: { select: { nomEntreprise: true } } },
    }),
  ]);

  const pipelineCounts = byStatus.reduce(
    (acc: Record<string, number>, s: { statutPipeline: string; _count: number }) => {
      acc[s.statutPipeline] = s._count;
      return acc;
    },
    {} as Record<string, number>,
  );

  const enPipeline =
    total -
    (pipelineCounts["identifie"] ?? 0) -
    (pipelineCounts["actif"] ?? 0);

  const actifs = pipelineCounts["actif"] ?? 0;

  return {
    total,
    byType,
    byStatus,
    averageScore: Math.round(avgScore._avg.score ?? 0),
    enPipeline,
    actifs,
    recentProspects,
    recentProjets,
  };
}

// ---------------------------------------------------------------------------
// getProspectsByStatus
// ---------------------------------------------------------------------------
export async function getProspectsByStatus() {
  const prospects = await prisma.prospect.findMany({
    select: {
      id: true,
      nomEntreprise: true,
      type: true,
      score: true,
      statutPipeline: true,
      ville: true,
    },
    orderBy: { score: "desc" },
  });

  const grouped = {} as Record<
    string,
    typeof prospects
  >;

  for (const status of PIPELINE_STATUS_ORDER) {
    grouped[status] = [];
  }
  for (const p of prospects) {
    grouped[p.statutPipeline].push(p);
  }

  return grouped;
}

// ---------------------------------------------------------------------------
// getCandidats
// ---------------------------------------------------------------------------
export async function getCandidats(filters?: {
  statut?: string;
  q?: string;
  type?: string;
  canton?: string;
  source?: string;
}) {
  const statut = filters?.statut ?? "en_attente";

  const where: Record<string, unknown> = { statut };
  if (filters?.type) where.type = filters.type;
  if (filters?.canton) where.canton = filters.canton;
  if (filters?.source) where.source = filters.source;
  if (filters?.q) {
    where.OR = [
      { nomEntreprise: { contains: filters.q, mode: "insensitive" } },
      { ville: { contains: filters.q, mode: "insensitive" } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.prospectCandidat.findMany({
      where,
      orderBy: { scrapedAt: "desc" },
    }),
    prisma.prospectCandidat.count({ where }),
  ]);

  return { items, total };
}

// ---------------------------------------------------------------------------
// getCandidat
// ---------------------------------------------------------------------------
export async function getCandidat(id: string) {
  return prisma.prospectCandidat.findUnique({ where: { id } });
}

// ---------------------------------------------------------------------------
// approveCandidat
// ---------------------------------------------------------------------------
export async function approveCandidat(id: string) {
  const candidat = await prisma.prospectCandidat.findUnique({ where: { id } });
  if (!candidat) throw new Error("Candidat introuvable");

  const knownSources: ProspectSource[] = ["sia", "local_ch", "fao", "google", "manual", "referral"];
  const source: ProspectSource = knownSources.includes(candidat.source as ProspectSource)
    ? (candidat.source as ProspectSource)
    : "manual";

  const typeMap: Record<string, ProspectType> = {
    architecte: "architecte",
    decorateur: "decorateur",
    poseur: "poseur",
    designer: "designer",
    agenceur: "agenceur",
    carreleur: "carreleur",
  };
  const type: ProspectType = (candidat.type && typeMap[candidat.type])
    ? typeMap[candidat.type]
    : "architecte";

  const prospect = await prisma.prospect.create({
    data: {
      nomEntreprise: candidat.nomEntreprise,
      type,
      ville: candidat.ville ?? null,
      canton: candidat.canton ?? "VD",
      codePostal: candidat.codePostal ?? null,
      adresse: candidat.adresse ?? null,
      email: candidat.email ?? null,
      telephone: candidat.telephone ?? null,
      siteWeb: candidat.siteWeb ?? null,
      source,
    },
  });

  const score = calculateScore(prospect);
  await prisma.prospect.update({ where: { id: prospect.id }, data: { score } });

  await prisma.prospectCandidat.update({
    where: { id },
    data: { statut: "approuve", reviewedAt: new Date() },
  });

  revalidatePath("/queue");
  revalidatePath("/prospects");
}

// ---------------------------------------------------------------------------
// clearQueue — supprime tous les candidats d'un statut donné
// ---------------------------------------------------------------------------
export async function clearQueue(statut: string): Promise<{ count: number }> {
  const { count } = await prisma.prospectCandidat.deleteMany({
    where: { statut },
  });
  revalidatePath("/queue");
  return { count };
}

// ---------------------------------------------------------------------------
// rejectCandidat
// ---------------------------------------------------------------------------
export async function rejectCandidat(id: string, reason?: string) {
  await prisma.prospectCandidat.update({
    where: { id },
    data: {
      statut: "rejete",
      reviewedAt: new Date(),
      rejectedReason: reason ?? null,
    },
  });
  revalidatePath("/queue");
}

// ---------------------------------------------------------------------------
// getSignalsCount
// ---------------------------------------------------------------------------
export async function getSignalsCount() {
  return prisma.signal.count({ where: { lu: false } });
}

// ---------------------------------------------------------------------------
// getSignals
// ---------------------------------------------------------------------------
export async function getSignals(lu?: boolean) {
  return prisma.signal.findMany({
    where: lu !== undefined ? { lu } : undefined,
    include: { prospect: { select: { id: true, nomEntreprise: true } } },
    orderBy: { detecteLe: "desc" },
  });
}

// ---------------------------------------------------------------------------
// markSignalRead
// ---------------------------------------------------------------------------
export async function markSignalRead(id: string) {
  await prisma.signal.update({ where: { id }, data: { lu: true } });
  revalidatePath("/veille");
}

// ---------------------------------------------------------------------------
// updateProspectScore
// ---------------------------------------------------------------------------
export async function updateProspectScore(id: string) {
  const prospect = await prisma.prospect.findUnique({
    where: { id },
    include: { projets: true },
  });
  if (!prospect) return;

  const score = calculateScore(prospect);
  await prisma.prospect.update({
    where: { id },
    data: { score },
  });
  revalidatePath(`/prospects/${id}`);
}

// ---------------------------------------------------------------------------
// enrichProspect — lance l'enrichissement web pour un prospect
// ---------------------------------------------------------------------------
export async function enrichProspect(id: string): Promise<{ fields: string[] }> {
  const prospect = await prisma.prospect.findUnique({
    where: { id },
    select: {
      id: true,
      nomEntreprise: true,
      ville: true,
      adresse: true,
      codePostal: true,
      telephone: true,
      email: true,
      siteWeb: true,
      instagram: true,
      linkedinEntreprise: true,
      tailleEquipe: true,
      anneeCreation: true,
      uid: true,
      source: true,
    },
  });
  if (!prospect) throw new Error("Prospect introuvable");

  const { enrichOne } = await import("./enrich");
  const result = await enrichOne(prospect, prisma);

  if (result.updated > 0) {
    // Recalculer le score après enrichissement
    const updated = await prisma.prospect.findUnique({
      where: { id },
      include: { projets: true },
    });
    if (updated) {
      const score = calculateScore(updated);
      await prisma.prospect.update({ where: { id }, data: { score } });
    }
    revalidatePath(`/prospects/${id}`);
  }

  return { fields: result.fields };
}

// ---------------------------------------------------------------------------
// updateScore — modification manuelle du score (prospect ou candidat)
// ---------------------------------------------------------------------------
export async function updateScore(
  id: string,
  score: number,
  type: "prospect" | "candidat"
): Promise<void> {
  const clamped = Math.max(0, Math.min(100, score));
  if (type === "prospect") {
    await prisma.prospect.update({
      where: { id },
      data: { scoreQualification: clamped, scoreManual: true },
    });
    revalidatePath("/prospects");
    revalidatePath(`/prospects/${id}`);
  } else {
    await prisma.prospectCandidat.update({
      where: { id },
      data: { matchScore: clamped, scoreManual: true },
    });
    revalidatePath("/queue");
    revalidatePath(`/queue/${id}`);
  }
}
