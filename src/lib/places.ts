/**
 * Google Places API (New) client — pour ProspectVD
 *
 * Docs : https://developers.google.com/maps/documentation/places/web-service/op-overview
 *
 * IMPORTANT — pricing :
 *  - L'API "New" facture par tier (Essentials / Pro / Enterprise) selon le FieldMask demandé.
 *  - On utilise un FieldMask "Pro" minimal qui inclut rating + userRatingCount.
 *  - On évite `reviews[]` (Enterprise tier, ~30 USD/1k).
 *  - Coût moyen attendu : ~17 USD / 1000 enrichissements = ~0.014 CHF par prospect.
 *
 * Configuration :
 *  - `GOOGLE_PLACES_API_KEY` dans `.env.local` (dev) + Vercel env vars (prod)
 *  - Restreindre la clé dans GCP Console (HTTP referrers + API restrictions)
 */

const PLACES_BASE = "https://places.googleapis.com/v1";

// FieldMask pour la recherche (Essentials tier) — quasi gratuit
const FIELD_MASK_SEARCH = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
].join(",");

// FieldMask pour les détails (Pro tier) — inclut rating
const FIELD_MASK_DETAILS = [
  "id",
  "displayName",
  "formattedAddress",
  "addressComponents",
  "location",
  "googleMapsUri",
  "internationalPhoneNumber",
  "nationalPhoneNumber",
  "websiteUri",
  "rating",
  "userRatingCount",
  "types",
  "businessStatus",
].join(",");

// ─── Types Places API ────────────────────────────────────────────────────────

export interface PlacesSearchResult {
  id: string;
  displayName?: { text: string; languageCode?: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
}

export interface PlacesDetailsResult {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  addressComponents?: Array<{
    longText: string;
    shortText: string;
    types: string[];
  }>;
  location?: { latitude: number; longitude: number };
  googleMapsUri?: string;
  internationalPhoneNumber?: string;
  nationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  types?: string[];
  businessStatus?: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY";
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getApiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) {
    throw new Error(
      "GOOGLE_PLACES_API_KEY non défini. Ajouter dans .env.local + Vercel env vars.",
    );
  }
  return key;
}

// ─── Endpoints Places API ────────────────────────────────────────────────────

export interface TextSearchOptions {
  /** Bias la recherche autour d'un point (les résultats peuvent être ailleurs) */
  locationBias?: { lat: number; lng: number; radiusMeters?: number };
  /** Restreint la recherche dans un cercle (filtre dur) */
  locationRestriction?: { lat: number; lng: number; radiusMeters: number };
  languageCode?: "fr" | "de" | "it" | "en";
  /** Max 20 selon l'API */
  maxResultCount?: number;
}

/**
 * Text Search — recherche par texte libre.
 * Coût : Essentials tier avec notre FieldMask = ~5 USD/1k.
 */
export async function placesTextSearch(
  textQuery: string,
  options?: TextSearchOptions,
): Promise<PlacesSearchResult[]> {
  const body: Record<string, unknown> = {
    textQuery,
    languageCode: options?.languageCode ?? "fr",
    maxResultCount: Math.min(options?.maxResultCount ?? 10, 20),
  };

  if (options?.locationRestriction) {
    body.locationRestriction = {
      circle: {
        center: {
          latitude: options.locationRestriction.lat,
          longitude: options.locationRestriction.lng,
        },
        radius: options.locationRestriction.radiusMeters,
      },
    };
  } else if (options?.locationBias) {
    body.locationBias = {
      circle: {
        center: {
          latitude: options.locationBias.lat,
          longitude: options.locationBias.lng,
        },
        radius: options.locationBias.radiusMeters ?? 5000,
      },
    };
  }

  const res = await fetch(`${PLACES_BASE}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": getApiKey(),
      "X-Goog-FieldMask": FIELD_MASK_SEARCH,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Places searchText failed: HTTP ${res.status} — ${err.slice(0, 300)}`);
  }

  const data = (await res.json()) as { places?: PlacesSearchResult[] };
  return data.places ?? [];
}

/**
 * Place Details — récupère le détail complet par place_id.
 * Coût : Pro tier avec notre FieldMask = ~17 USD/1k.
 */
export async function placesDetails(
  placeId: string,
  languageCode: "fr" | "de" | "it" | "en" = "fr",
): Promise<PlacesDetailsResult | null> {
  const url = `${PLACES_BASE}/places/${encodeURIComponent(placeId)}?languageCode=${languageCode}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": getApiKey(),
      "X-Goog-FieldMask": FIELD_MASK_DETAILS,
    },
    signal: AbortSignal.timeout(10000),
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Places details failed: HTTP ${res.status} — ${err.slice(0, 300)}`);
  }

  return (await res.json()) as PlacesDetailsResult;
}

// ─── Enrichissement d'un prospect ────────────────────────────────────────────

export interface PlacesEnrichInput {
  nomEntreprise: string;
  ville?: string | null;
  adresse?: string | null;
  langue?: string;
}

export interface PlacesEnrichResult {
  found: boolean;
  placeId?: string;
  googleMapsUrl?: string;
  googleRating?: number;
  googleReviewCount?: number;
  siteWeb?: string;
  telephone?: string;
  adresse?: string;
  businessStatus?: string;
  /** Score de confiance du match (heuristique simple) */
  matchConfidence?: number;
}

/**
 * Cherche un prospect dans Google Places et retourne les données utiles.
 *
 * Stratégie :
 *  1. Text Search avec "nom + adresse + ville" comme requête
 *  2. On prend le 1er résultat (les heuristiques de Google sont bonnes)
 *  3. Vérification heuristique : le displayName doit contenir un mot-clé du nom
 *  4. Si match : Place Details avec FieldMask Pro
 *
 * Ne mute pas la base. Le caller décide quoi écrire.
 */
export async function enrichWithPlaces(
  input: PlacesEnrichInput,
): Promise<PlacesEnrichResult> {
  // Construction de la requête : nom + adresse + ville
  const parts = [input.nomEntreprise];
  if (input.adresse) parts.push(input.adresse);
  if (input.ville) parts.push(input.ville);
  const query = parts.join(", ");

  const lang = (input.langue as "fr" | "de" | "it" | "en") ?? "fr";

  const results = await placesTextSearch(query, {
    languageCode: lang,
    maxResultCount: 3,
  });

  if (results.length === 0 || !results[0]?.id) {
    return { found: false };
  }

  // Heuristique de confiance : on vérifie que le displayName du 1er résultat
  // contient au moins un mot significatif (>3 chars) du nom recherché
  const firstResult = results[0];
  const displayName = firstResult.displayName?.text?.toLowerCase() ?? "";
  const nameWords = input.nomEntreprise
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const matchedWords = nameWords.filter((w) => displayName.includes(w));
  const confidence = nameWords.length > 0 ? matchedWords.length / nameWords.length : 0;

  // Si moins de 30% de mots matchent, on considère que ce n'est pas le bon
  if (confidence < 0.3) {
    return { found: false, matchConfidence: confidence };
  }

  const details = await placesDetails(firstResult.id, lang);
  if (!details) return { found: false };

  return {
    found: true,
    placeId: details.id,
    googleMapsUrl: details.googleMapsUri,
    googleRating: details.rating,
    googleReviewCount: details.userRatingCount,
    siteWeb: details.websiteUri,
    telephone: details.internationalPhoneNumber ?? details.nationalPhoneNumber,
    adresse: details.formattedAddress,
    businessStatus: details.businessStatus,
    matchConfidence: confidence,
  };
}
