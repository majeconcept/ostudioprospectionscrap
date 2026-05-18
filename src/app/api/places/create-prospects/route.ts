/**
 * POST /api/places/create-prospects
 *
 * Crée des Prospects en BDD à partir de Place IDs Google.
 * Pour chaque Place ID :
 *   1. Fetch des détails via Places API
 *   2. Vérification doublon (nom + ville case-insensitive)
 *   3. Si nouveau : INSERT dans Prospect avec source = places_api
 *   4. Calcul du score immédiat
 *
 * Body :
 *   {
 *     placeIds: string[]
 *     type: ProspectType                   // ex: "architecte" | "pme_tertiaire" | ...
 *     specialisations?: Specialisation[]   // optionnel
 *     canton?: string                       // ex: "VD"
 *     langue?: "fr" | "de" | "it"
 *   }
 *
 * Retourne :
 *   {
 *     ok: true,
 *     created: number,
 *     duplicates: number,
 *     errors: number,
 *     prospectIds: string[]
 *   }
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { placesDetails } from "@/lib/places";
import { calculateScoreDetail } from "@/lib/scoring";
import type {
  ProspectType,
  Specialisation,
  ProspectSource,
} from "@/generated/prisma/client";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60; // peut prendre du temps si beaucoup de placeIds

interface CreateBody {
  placeIds?: string[];
  type?: ProspectType;
  specialisations?: Specialisation[];
  canton?: string;
  langue?: "fr" | "de" | "it";
}

/**
 * Extrait code postal + ville depuis addressComponents Google Places.
 */
function extractAddressInfo(components: Array<{ longText: string; shortText: string; types: string[] }> | undefined): {
  codePostal?: string;
  ville?: string;
} {
  if (!components) return {};
  let codePostal: string | undefined;
  let ville: string | undefined;
  for (const c of components) {
    if (c.types.includes("postal_code")) codePostal = c.longText;
    if (c.types.includes("locality") || c.types.includes("postal_town")) ville = c.longText;
  }
  return { codePostal, ville };
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as CreateBody | null;
  if (!body?.placeIds || body.placeIds.length === 0) {
    return NextResponse.json({ error: "placeIds requis (non vide)" }, { status: 400 });
  }
  if (!body.type) {
    return NextResponse.json({ error: "type requis" }, { status: 400 });
  }

  const langue = body.langue ?? "fr";
  const canton = body.canton ?? "VD";

  const stats = {
    created: 0,
    duplicates: 0,
    errors: 0,
    prospectIds: [] as string[],
  };

  for (const placeId of body.placeIds) {
    try {
      const details = await placesDetails(placeId, langue);
      if (!details) {
        stats.errors++;
        continue;
      }

      const name = details.displayName?.text;
      if (!name) {
        stats.errors++;
        continue;
      }

      const { codePostal, ville } = extractAddressInfo(details.addressComponents);

      // Déduplication : nom + ville (case-insensitive)
      const existing = await prisma.prospect.findFirst({
        where: {
          nomEntreprise: { equals: name, mode: "insensitive" },
          ...(ville ? { ville: { equals: ville, mode: "insensitive" } } : {}),
        },
        select: { id: true },
      });

      if (existing) {
        stats.duplicates++;
        continue;
      }

      // Création
      const created = await prisma.prospect.create({
        data: {
          nomEntreprise: name,
          type: body.type,
          specialisations: body.specialisations ?? [],
          adresse: details.formattedAddress ?? null,
          ville: ville ?? null,
          codePostal: codePostal ?? null,
          canton,
          siteWeb: details.websiteUri ?? null,
          telephone:
            details.internationalPhoneNumber ?? details.nationalPhoneNumber ?? null,
          googleMapsUrl: details.googleMapsUri ?? null,
          googleRating: details.rating ?? null,
          googleReviewCount: details.userRatingCount ?? null,
          source: "places_api" as ProspectSource,
          langue,
          enrichedAt: new Date(),
          lastEnrichedPipelineAt: new Date(),
        },
        include: { projets: true },
      });

      // Calcul immédiat du score
      const scoreDetail = calculateScoreDetail(created);
      await prisma.prospect.update({
        where: { id: created.id },
        data: {
          scoreQualification: scoreDetail.total,
          scoreDetail: scoreDetail as never,
          tierQualification: scoreDetail.tier,
        },
      });

      stats.created++;
      stats.prospectIds.push(created.id);
    } catch (err) {
      console.error("[places/create-prospects]", placeId, err);
      stats.errors++;
    }
  }

  return NextResponse.json({ ok: true, ...stats });
}
