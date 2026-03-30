/**
 * Website Contact Extractor
 * Scrape le site web d'une entreprise pour extraire email, téléphone, réseaux sociaux
 *
 * Stratégie :
 * 1. Page d'accueil
 * 2. Pages /contact, /nous-contacter, /kontakt, /a-propos
 * 3. Regex sur le HTML pour email + téléphone suisse
 * 4. Liens Instagram / LinkedIn
 */

import * as cheerio from "cheerio";

const DELAY = 400;
const MAX_PAGES = 3;

export interface WebsiteResult {
  email?: string;
  telephone?: string;
  instagram?: string;
  linkedin?: string;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Regex email — exclut les faux positifs courants */
const EMAIL_RE = /\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/g;
const EMAIL_EXCLUDE = /\.(png|jpg|gif|svg|webp|woff|ttf)$/i;

/** Téléphone suisse : 0XX XXX XX XX ou +41 XX XXX XX XX */
const PHONE_RE =
  /(?:\+41|0041|0)[\s\-.]?(?:\d{2})[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}/g;

function extractEmails(html: string): string[] {
  // Chercher aussi dans les href="mailto:"
  const mailtoMatches = [...html.matchAll(/href="mailto:([^"?]+)/gi)].map(
    (m) => m[1].trim()
  );
  const textMatches = [...html.matchAll(EMAIL_RE)]
    .map((m) => m[1])
    .filter((e) => !EMAIL_EXCLUDE.test(e));

  return [...new Set([...mailtoMatches, ...textMatches])];
}

function extractPhones(html: string): string[] {
  // Chercher aussi dans href="tel:"
  const telMatches = [...html.matchAll(/href="tel:([^"]+)/gi)].map((m) =>
    m[1].trim()
  );
  const textMatches = [...html.matchAll(PHONE_RE)].map((m) => m[0].trim());
  return [...new Set([...telMatches, ...textMatches])];
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("41") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+41${digits.slice(1)}`;
  return raw;
}

/** Résout une URL relative par rapport à la base */
function resolveUrl(base: string, path: string): string | null {
  try {
    return new URL(path, base).href;
  } catch {
    return null;
  }
}

/** Fetch une page web, retourne null si erreur */
async function fetchPage(url: string): Promise<string | null> {
  try {
    await sleep(DELAY);
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "fr-CH,fr;q=0.9,de;q=0.8",
      },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") ?? "";
    if (!ct.includes("html")) return null;
    return res.text();
  } catch {
    return null;
  }
}

const CONTACT_PATHS = [
  "/contact",
  "/contacts",
  "/nous-contacter",
  "/kontakt",
  "/contact-us",
  "/a-propos",
  "/about",
  "/impressum",
];

export async function extractContactFromWebsite(
  siteUrl: string
): Promise<WebsiteResult> {
  const result: WebsiteResult = {};

  // Normaliser l'URL
  let baseUrl: string;
  try {
    const u = new URL(siteUrl.startsWith("http") ? siteUrl : `https://${siteUrl}`);
    baseUrl = `${u.protocol}//${u.host}`;
  } catch {
    return result;
  }

  const pagesToScan: string[] = [baseUrl];

  // Chercher les liens de contact sur la page d'accueil pour prioriser
  const homePage = await fetchPage(baseUrl);
  if (homePage) {
    const $ = cheerio.load(homePage);

    // Trouver les liens contact dans la navigation
    $("a[href]").each((_, el) => {
      const href = $(el).attr("href") ?? "";
      const text = $(el).text().toLowerCase();
      const isContactLink =
        CONTACT_PATHS.some((p) => href.toLowerCase().includes(p)) ||
        ["contact", "kontakt", "über uns", "impressum"].some((k) =>
          text.includes(k)
        );
      if (isContactLink) {
        const resolved = resolveUrl(baseUrl, href);
        if (resolved && !pagesToScan.includes(resolved)) {
          pagesToScan.push(resolved);
        }
      }
    });

    // Instagram
    $('a[href*="instagram.com"]').first().each((_, el) => {
      const href = $(el).attr("href");
      if (href) result.instagram = href;
    });

    // LinkedIn
    $('a[href*="linkedin.com/company"]').first().each((_, el) => {
      const href = $(el).attr("href");
      if (href) result.linkedin = href;
    });

    // Extraire de la page d'accueil déjà
    const emails = extractEmails(homePage);
    const phones = extractPhones(homePage);
    if (emails[0]) result.email = emails[0];
    if (phones[0]) result.telephone = normalizePhone(phones[0]);
  }

  // Scanner les pages contact (max MAX_PAGES)
  const contactPages = pagesToScan
    .slice(1)  // ignorer la home déjà scannée
    .slice(0, MAX_PAGES);

  // Ajouter les paths standards si pas trouvé via liens
  if (contactPages.length === 0) {
    contactPages.push(
      resolveUrl(baseUrl, "/contact") ?? "",
      resolveUrl(baseUrl, "/kontakt") ?? "",
      resolveUrl(baseUrl, "/impressum") ?? ""
    );
  }

  for (const pageUrl of contactPages.filter(Boolean)) {
    if (result.email && result.telephone) break; // déjà complet

    const html = await fetchPage(pageUrl);
    if (!html) continue;

    if (!result.email) {
      const emails = extractEmails(html);
      if (emails[0]) result.email = emails[0];
    }
    if (!result.telephone) {
      const phones = extractPhones(html);
      if (phones[0]) result.telephone = normalizePhone(phones[0]);
    }
    if (!result.instagram) {
      const $ = cheerio.load(html);
      $('a[href*="instagram.com"]').first().each((_, el) => {
        const href = $(el).attr("href");
        if (href) result.instagram = href;
      });
    }
  }

  return result;
}
