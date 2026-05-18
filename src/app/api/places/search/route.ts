/**
 * POST /api/places/search
 *
 * Recherche Google Places avec terme + ville + rayon, retourne les résultats
 * SANS les persister en BDD. Permet de prévisualiser avant import.
 *
 * Body:
 *   {
 *     query: string             // ex: "architecte d'intérieur"
 *     ville?: string            // ex: "Lausanne" — optionnel mais recommandé
 *     canton?: string           // ex: "VD" — fallback si ville absente
 *     radiusKm?: number         // ex: 10 — défaut 10 km
 *     langue?: "fr" | "de" | "it"
 *     maxResults?: number       // ex: 20 — défaut 20, max 20
 *   }
 *
 * Retourne :
 *   {
 *     ok: true,
 *     results: Array<{
 *       placeId, name, formattedAddress, location, rating, userRatingCount, ...
 *     }>,
 *     centerUsed: { lat, lng, source: "ville" | "canton_fallback" }
 *   }
 */

import { NextRequest, NextResponse } from "next/server";
import { placesTextSearch, placesDetails } from "@/lib/places";
import { getCoords, getCoordsOrCantonCenter, langueForCanton } from "@/lib/sr-coords";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

interface SearchBody {
  query?: string;
  ville?: string;
  canton?: string;
  radiusKm?: number;
  langue?: "fr" | "de" | "it";
  maxResults?: number;
  /** Si true, fait un Place Details supplémentaire par résultat (coûteux) */
  fetchDetails?: boolean;
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => null)) as SearchBody | null;
  if (!body?.query) {
    return NextResponse.json({ error: "query requis" }, { status: 400 });
  }

  const canton = body.canton ?? "VD";
  const langue = body.langue ?? langueForCanton(canton);
  const radiusKm = Math.min(Math.max(body.radiusKm ?? 10, 1), 50);
  const maxResults = Math.min(body.maxResults ?? 20, 20);

  // Calcul du centre
  let centerLat: number;
  let centerLng: number;
  let centerSource: "ville" | "canton_fallback";

  const villeCoords = body.ville ? getCoords(body.ville) : null;
  if (villeCoords) {
    [centerLat, centerLng] = villeCoords;
    centerSource = "ville";
  } else {
    [centerLat, centerLng] = getCoordsOrCantonCenter(body.ville, canton);
    centerSource = "canton_fallback";
  }

  try {
    const results = await placesTextSearch(body.query, {
      locationRestriction: {
        lat: centerLat,
        lng: centerLng,
        radiusMeters: radiusKm * 1000,
      },
      languageCode: langue,
      maxResultCount: maxResults,
    });

    // Optionnel : fetch des détails (rating + reviews) pour chaque résultat.
    // Coût : +17 USD/1k. Désactivé par défaut.
    let enriched = results.map((r) => ({
      placeId: r.id,
      name: r.displayName?.text ?? "",
      formattedAddress: r.formattedAddress ?? null,
      location: r.location ?? null,
      rating: null as number | null,
      userRatingCount: null as number | null,
      websiteUri: null as string | null,
      phone: null as string | null,
    }));

    if (body.fetchDetails) {
      enriched = await Promise.all(
        results.map(async (r) => {
          const base = {
            placeId: r.id,
            name: r.displayName?.text ?? "",
            formattedAddress: r.formattedAddress ?? null,
            location: r.location ?? null,
            rating: null as number | null,
            userRatingCount: null as number | null,
            websiteUri: null as string | null,
            phone: null as string | null,
          };
          try {
            const d = await placesDetails(r.id, langue);
            if (d) {
              base.rating = d.rating ?? null;
              base.userRatingCount = d.userRatingCount ?? null;
              base.websiteUri = d.websiteUri ?? null;
              base.phone = d.internationalPhoneNumber ?? d.nationalPhoneNumber ?? null;
            }
          } catch {
            /* ignore — on garde les données de search */
          }
          return base;
        }),
      );
    }

    return NextResponse.json({
      ok: true,
      results: enriched,
      centerUsed: { lat: centerLat, lng: centerLng, source: centerSource },
      queryParams: { query: body.query, canton, radiusKm, langue, maxResults },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
