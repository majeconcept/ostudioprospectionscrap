import { prisma } from "@/lib/db";
import type { NextRequest } from "next/server";

function isAuthorized(request: NextRequest): boolean {
  const secret = request.headers.get("x-scraper-secret");
  const expected = process.env.SCRAPER_SECRET;
  if (!expected) return false;
  return secret === expected;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const counts = await prisma.prospectCandidat.groupBy({
    by: ["statut"],
    _count: true,
  });

  const stats = counts.reduce(
    (acc: Record<string, number>, row: { statut: string; _count: number }) => {
      acc[row.statut] = row._count;
      return acc;
    },
    {} as Record<string, number>
  );

  return Response.json({ stats });
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const data = body as Record<string, unknown>;

  if (!data.nomEntreprise || typeof data.nomEntreprise !== "string") {
    return Response.json({ error: "nomEntreprise is required" }, { status: 400 });
  }
  if (!data.source || typeof data.source !== "string") {
    return Response.json({ error: "source is required" }, { status: 400 });
  }

  try {
    const candidat = await prisma.prospectCandidat.create({
      data: {
        nomEntreprise: data.nomEntreprise,
        type: typeof data.type === "string" ? data.type : null,
        ville: typeof data.ville === "string" ? data.ville : null,
        canton: typeof data.canton === "string" ? data.canton : null,
        codePostal: typeof data.codePostal === "string" ? data.codePostal : null,
        adresse: typeof data.adresse === "string" ? data.adresse : null,
        email: typeof data.email === "string" ? data.email : null,
        telephone: typeof data.telephone === "string" ? data.telephone : null,
        siteWeb: typeof data.siteWeb === "string" ? data.siteWeb : null,
        contactPrincipal:
          typeof data.contactPrincipal === "string" ? data.contactPrincipal : null,
        source: data.source,
        sourceUrl: typeof data.sourceUrl === "string" ? data.sourceUrl : null,
        matchScore: typeof data.matchScore === "number" ? data.matchScore : null,
        matchProspectId:
          typeof data.matchProspectId === "string" ? data.matchProspectId : null,
        rawData: data.rawData !== undefined ? (data.rawData as object) : undefined,
      },
    });

    return Response.json({ id: candidat.id }, { status: 201 });
  } catch (err) {
    console.error("[queue/POST]", err);
    return Response.json({ error: "Failed to create candidat" }, { status: 400 });
  }
}
