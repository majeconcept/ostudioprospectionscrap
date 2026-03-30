/**
 * local.ch — Pages jaunes suisses
 * Scrape les résultats de recherche pour extraire téléphone, site web, adresse
 *
 * Stratégie :
 * 1. GET https://www.local.ch/fr/q?what={name}&where={city}
 * 2. Cheerio parse du HTML → extraction du premier résultat pertinent
 * 3. Fallback sur les données structurées JSON-LD si disponibles
 */

import * as cheerio from "cheerio";

const DELAY = 500;

export interface LocalChResult {
  telephone?: string;
  siteWeb?: string;
  adresse?: string;
  codePostal?: string;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Normalise un numéro de téléphone suisse → +41XXXXXXXXX */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("41") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+41${digits.slice(1)}`;
  return raw.trim();
}

/** Extrait les données JSON-LD LocalBusiness si présentes */
function parseJsonLd(html: string): Partial<LocalChResult> {
  const result: Partial<LocalChResult> = {};
  const matches = html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi);

  for (const match of matches) {
    try {
      const data = JSON.parse(match[1]);
      const item = Array.isArray(data) ? data[0] : data;
      if (!item) continue;

      if (item.telephone) result.telephone = normalizePhone(item.telephone);
      if (item.url) result.siteWeb = item.url;
      if (item.address?.streetAddress) result.adresse = item.address.streetAddress;
      if (item.address?.postalCode) result.codePostal = item.address.postalCode;
    } catch {
      // JSON invalide, on ignore
    }
  }

  return result;
}

export async function searchLocalCh(
  nomEntreprise: string,
  ville: string
): Promise<LocalChResult | null> {
  const url = `https://www.local.ch/fr/q?what=${encodeURIComponent(nomEntreprise)}&where=${encodeURIComponent(ville)}&lang=fr`;

  try {
    await sleep(DELAY);
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "fr-CH,fr;q=0.9",
      },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const html = await res.text();

    // 1. Tenter JSON-LD d'abord (plus fiable)
    const jsonLd = parseJsonLd(html);
    if (jsonLd.telephone || jsonLd.siteWeb) return jsonLd as LocalChResult;

    // 2. Cheerio fallback
    const $ = cheerio.load(html);
    const result: LocalChResult = {};

    // Téléphone — chercher dans divers sélecteurs courants
    const telSelectors = [
      'a[href^="tel:"]',
      '[class*="phone"]',
      '[class*="tel"]',
      '[itemprop="telephone"]',
    ];
    for (const sel of telSelectors) {
      const el = $(sel).first();
      if (el.length) {
        const raw = el.attr("href")?.replace("tel:", "") ?? el.text();
        if (raw) { result.telephone = normalizePhone(raw); break; }
      }
    }

    // Site web
    const webSelectors = [
      'a[href^="http"]:not([href*="local.ch"])',
      '[itemprop="url"]',
      '[class*="website"]',
    ];
    for (const sel of webSelectors) {
      const el = $(sel).first();
      const href = el.attr("href");
      if (href && !href.includes("local.ch") && !href.includes("javascript")) {
        result.siteWeb = href;
        break;
      }
    }

    // Adresse
    $('[itemprop="streetAddress"], [class*="address"]').first().each((_, el) => {
      const text = $(el).text().trim();
      if (text) result.adresse = text;
    });

    return (result.telephone || result.siteWeb) ? result : null;
  } catch {
    return null;
  }
}
