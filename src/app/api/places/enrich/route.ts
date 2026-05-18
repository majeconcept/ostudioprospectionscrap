/**
 * POST /api/places/enrich
 *
 * Body: { prospectId: string }
 *
 * Enrichit un prospect existant avec les données Google Places :
 *  - googleMapsUrl
 *  - googleRating + googleReviewCount
 *  - siteWeb, telephone, adresse (si pas déjà renseignés ou plus fiables)
 *
 * Retourne :
 *  - { ok: true, found: true, data: {...} } si match trouvé
 *  - { ok: true, found: false } si aucun match
 *  - { error: string } sur erreur (400 / 404 / 500)
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { enrichWithPlaces } from "@/lib/places";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as { prospectId?: string } | null;
  if (!body?.prospectId) {
    return NextResponse.json({ error: "prospectId requis" }, { status: 400 });
  }

  const prospect = await prisma.prospect.findUnique({
    where: { id: body.prospectId },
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

  if (!prospect) {
    return NextResponse.json({ error: "Prospect introuvable" }, { status: 404 });
  }

  try {
    const result = await enrichWithPlaces({
      nomEntreprise: prospect.nomEntreprise,
      ville: prospect.ville,
      adresse: prospect.adresse,
      langue: prospect.langue,
    });

    if (!result.found) {
      return NextResponse.json({ ok: true, found: false, matchConfidence: result.matchConfidence });
    }

    // Stratégie d'écriture : on n'écrase JAMAIS un téléphone ou site déjà présents
    // (déjà vérifiés/enrichis par d'autres sources). On complète seulement.
    const updateData: Record<string, unknown> = {
      googleMapsUrl: result.googleMapsUrl,
      googleRating: result.googleRating,
      googleReviewCount: result.googleReviewCount,
      lastEnrichedPipelineAt: new Date(),
    };
    if (result.siteWeb && !prospect.siteWeb) updateData.siteWeb = result.siteWeb;
    if (result.telephone && !prospect.telephone) updateData.telephone = result.telephone;

    await prisma.prospect.update({
      where: { id: prospect.id },
      data: updateData,
    });

    return NextResponse.json({ ok: true, found: true, data: result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
