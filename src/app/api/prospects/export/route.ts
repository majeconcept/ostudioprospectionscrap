import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const type = searchParams.get("type") ?? undefined;
  const statut = searchParams.get("statut") ?? undefined;
  const q = searchParams.get("q") ?? undefined;

  const where: Record<string, unknown> = {};
  if (type && type !== "all") where.type = type;
  if (statut && statut !== "all") where.statutPipeline = statut;
  if (q) {
    where.OR = [
      { nomEntreprise: { contains: q, mode: "insensitive" } },
      { ville: { contains: q, mode: "insensitive" } },
    ];
  }

  const prospects = await prisma.prospect.findMany({
    where,
    orderBy: { creeLe: "desc" },
    select: {
      nomEntreprise: true,
      type: true,
      ville: true,
      canton: true,
      telephone: true,
      email: true,
      siteWeb: true,
      adresse: true,
      score: true,
      scoreQualification: true,
      statutPipeline: true,
      source: true,
      creeLe: true,
      notes: { select: { contenu: true }, take: 1, orderBy: { creeLe: "desc" } },
    },
  });

  const headers = [
    "Entreprise", "Type", "Ville", "Canton", "Téléphone", "Email",
    "Site web", "Adresse", "Score", "Statut", "Source", "Date", "Note",
  ];

  const rows = prospects.map((p) => [
    p.nomEntreprise,
    p.type,
    p.ville ?? "",
    p.canton,
    p.telephone ?? "",
    p.email ?? "",
    p.siteWeb ?? "",
    p.adresse ?? "",
    String(p.scoreQualification ?? p.score),
    p.statutPipeline,
    p.source,
    new Date(p.creeLe).toLocaleDateString("fr-CH"),
    p.notes[0]?.contenu ?? "",
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(";")
    )
    .join("\n");

  return new NextResponse("\uFEFF" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="prospects-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
