/**
 * ProspectVD — Enrichissement de fiches (v2)
 *
 * Sources (parallèles) :
 *  1. Zefix detail API      → adresse officielle, code postal (via UID stocké ou re-search)
 *  2. local.ch              → téléphone, site web, adresse
 *  3. annuaire.ch           → téléphone, site web (fallback local.ch)
 *  4. DuckDuckGo HTML       → découverte site web si aucune source ne l'a trouvé
 *  5. Website extractor     → email, tel, Instagram, LinkedIn, tailleEquipe, anneeCreation
 */

import * as cheerio from "cheerio";

const ZEFIX_BASE = "https://www.zefix.ch/ZefixREST/api/v1";

// ─── Types publics ────────────────────────────────────────────────────────────

export interface EnrichUpdate {
  adresse?: string;
  codePostal?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  siteWeb?: string;
  instagram?: string;
  linkedinEntreprise?: string;
  tailleEquipe?: number;
  anneeCreation?: number;
  uid?: string;
  enrichedAt?: Date;
}

export interface EnrichResult {
  updated: number;
  fields: string[];
}

export type ProspectInput = {
  id: string;
  nomEntreprise: string;
  ville: string | null;
  adresse: string | null;
  codePostal: string | null;
  telephone: string | null;
  email: string | null;
  siteWeb: string | null;
  instagram: string | null;
  linkedinEntreprise: string | null;
  tailleEquipe: number | null;
  anneeCreation: number | null;
  uid?: string | null;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Normalise un numéro suisse → +41XXXXXXXXX */
function normalizePhone(raw: string): string {
  const clean = raw.replace(/[\s\-.()/]/g, "");
  const digits = clean.replace(/\D/g, "");
  if (digits.startsWith("410") && digits.length === 12) return `+41${digits.slice(3)}`;
  if (digits.startsWith("41") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+41${digits.slice(1)}`;
  return raw.trim();
}

/** Vérifie qu'un numéro a l'air valide */
function isValidPhone(p: string): boolean {
  const d = p.replace(/\D/g, "");
  return d.length >= 9 && d.length <= 13;
}

/** Filtre les emails génériques / faux positifs */
function isValidEmail(e: string): boolean {
  if (!e.includes("@")) return false;
  const lower = e.toLowerCase();
  const bad = ["noreply", "no-reply", "donotreply", "example.com", "domain.com",
               "yourdomain", "sentry.io", "cloudflare", ".png", ".jpg", ".gif",
               "w3.org", "schema.org", "google.com", "facebook.com"];
  return !bad.some((b) => lower.includes(b));
}

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function fetchHtml(url: string, timeoutMs = 12000): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html", "Accept-Language": "fr-CH,fr;q=0.9,de;q=0.8" },
      signal: AbortSignal.timeout(timeoutMs),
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

// ─── Regex de contact ─────────────────────────────────────────────────────────

// Téléphone suisse (fixe + mobile)
const PHONE_RE = /(?:\+41|0041|0)[\s\-.]?(?:\d{2})[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}/g;
// Email
const EMAIL_RE = /\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/g;
// Taille équipe: "12 collaborateurs", "équipe de 5", "5 employés"
const TEAM_RE = /(?:équipe\s+(?:de\s+)?|team\s+of\s+|(\d+)\s+(?:collaborateurs?|employés?|mitarbeiter|personne?s?))/i;
// Année fondation: "fondée en 2005", "seit 2010", "since 2008", "established 2015"
const YEAR_RE = /(?:fond[eé]e?\s+en|depuis|since|established|created?|gegr[üu]ndet|ab)\s+((?:19|20)\d{2})/i;

// ─── Source 1 : Zefix detail ──────────────────────────────────────────────────

interface ZefixDetailFirm {
  address?: { street?: string; houseNumber?: string; zip?: string; city?: string };
  uid?: string;
}

async function fetchZefixDetail(uid: string): Promise<{
  adresse?: string; codePostal?: string; ville?: string;
} | null> {
  try {
    await sleep(250);
    const res = await fetch(`${ZEFIX_BASE}/firm/${encodeURIComponent(uid)}.json`, {
      headers: { Accept: "application/json", "User-Agent": "ProspectVD/1.0" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json() as ZefixDetailFirm;
    const addr = data.address;
    if (!addr) return null;
    return {
      adresse: [addr.street, addr.houseNumber].filter(Boolean).join(" ") || undefined,
      codePostal: addr.zip || undefined,
      ville: addr.city || undefined,
    };
  } catch { return null; }
}

async function zefixSearchAndDetail(name: string, ville: string | null): Promise<{
  uid?: string; adresse?: string; codePostal?: string; ville?: string;
} | null> {
  try {
    await sleep(250);
    const res = await fetch(`${ZEFIX_BASE}/firm/search.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "User-Agent": "ProspectVD/1.0" },
      body: JSON.stringify({ name, maxEntries: 5, languageKey: "fr", activeOnly: true, offset: 0 }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = await res.json() as { list?: Array<{ uid: string; name: string; legalSeat: string }> };
    const match = data.list?.find(
      (f) => f.name.toLowerCase() === name.toLowerCase() ||
        (ville && f.legalSeat.toLowerCase() === ville.toLowerCase())
    );
    if (!match) return null;
    const detail = await fetchZefixDetail(match.uid);
    return { uid: match.uid, ...detail };
  } catch { return null; }
}

// ─── Source 2 : local.ch ─────────────────────────────────────────────────────

function extractJsonLd(html: string): { telephone?: string; siteWeb?: string; adresse?: string } {
  const r: { telephone?: string; siteWeb?: string; adresse?: string } = {};
  for (const m of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const items = JSON.parse(m[1]);
      const d = Array.isArray(items) ? items[0] : items;
      if (!d) continue;
      const t = d.telephone ?? d.contactPoint?.telephone;
      if (t) r.telephone = normalizePhone(String(t));
      if (d.url && !d.url.includes("local.ch") && !d.url.includes("annuaire.ch")) r.siteWeb = d.url;
      if (d.address?.streetAddress) r.adresse = d.address.streetAddress;
    } catch { /* ignore */ }
  }
  return r;
}

async function searchLocalCh(name: string, ville: string): Promise<{
  telephone?: string; siteWeb?: string; adresse?: string;
} | null> {
  const url = `https://www.local.ch/fr/q?what=${encodeURIComponent(name)}&where=${encodeURIComponent(ville)}&lang=fr`;
  try {
    await sleep(400);
    const html = await fetchHtml(url);
    if (!html) return null;

    const ld = extractJsonLd(html);
    if (ld.telephone || ld.siteWeb) return ld;

    const $ = cheerio.load(html);
    const r: { telephone?: string; siteWeb?: string; adresse?: string } = {};

    for (const sel of ['a[href^="tel:"]', '[itemprop="telephone"]', '[class*="phone"]', '[data-cy*="phone"]']) {
      const el = $(sel).first();
      if (!el.length) continue;
      const raw = el.attr("href")?.replace("tel:", "") ?? el.text().trim();
      if (raw && isValidPhone(raw)) { r.telephone = normalizePhone(raw); break; }
    }
    for (const sel of ['a[href^="https"]:not([href*="local.ch"])', '[itemprop="url"]', 'a[class*="website"]']) {
      const href = $(sel).first().attr("href");
      if (href && !href.includes("local.ch") && href.startsWith("http")) { r.siteWeb = href; break; }
    }
    $('[itemprop="streetAddress"]').first().each((_, el) => {
      const t = $(el).text().trim(); if (t) r.adresse = t;
    });
    return (r.telephone || r.siteWeb) ? r : null;
  } catch { return null; }
}

// ─── Source 3 : annuaire.ch ──────────────────────────────────────────────────

async function searchAnnuaire(name: string, ville: string): Promise<{
  telephone?: string; siteWeb?: string;
} | null> {
  const url = `https://www.annuaire.ch/fr/q?what=${encodeURIComponent(name)}&where=${encodeURIComponent(ville)}`;
  try {
    await sleep(450);
    const html = await fetchHtml(url);
    if (!html) return null;

    const ld = extractJsonLd(html);
    if (ld.telephone || ld.siteWeb) return ld;

    const $ = cheerio.load(html);
    const r: { telephone?: string; siteWeb?: string } = {};

    const telEl = $('a[href^="tel:"]').first();
    if (telEl.length) {
      const raw = telEl.attr("href")!.replace("tel:", "");
      if (isValidPhone(raw)) r.telephone = normalizePhone(raw);
    }
    $('a[href^="http"]').each((_, el) => {
      if (r.siteWeb) return;
      const href = $(el).attr("href") ?? "";
      if (!href.includes("annuaire.ch") && !href.includes("local.ch") && href.startsWith("http")) {
        r.siteWeb = href;
      }
    });
    return (r.telephone || r.siteWeb) ? r : null;
  } catch { return null; }
}

// ─── Source 4 : DuckDuckGo website discovery ─────────────────────────────────

// Domaines de répertoires à ignorer
const DIRECTORY_DOMAINS = [
  "local.ch", "annuaire.ch", "linkedin.com", "facebook.com",
  "google.com", "bing.com", "wikipedia.org", "instagram.com",
  "yellow.ch", "monsieur.ch", "zefix.ch", "uid.admin.ch",
  "twitter.com", "yelp.com", "foursquare.com",
];

function isDirectorySite(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return DIRECTORY_DOMAINS.some((d) => host.includes(d));
  } catch { return true; }
}

async function discoverWebsite(name: string, ville: string): Promise<string | null> {
  const query = `"${name}" "${ville}" site:ch`;
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;

  try {
    await sleep(600);
    const html = await fetchHtml(url, 15000);
    if (!html) return null;

    const $ = cheerio.load(html);
    let found: string | null = null;

    $("a.result__a, a.result__url, .result__extras__url").each((_, el) => {
      if (found) return;
      const href = $(el).attr("href") ?? "";
      // DuckDuckGo wraps links via /l/?uddg=
      const match = href.match(/uddg=([^&]+)/);
      const actualUrl = match ? decodeURIComponent(match[1]) : href;
      if (actualUrl.startsWith("http") && !isDirectorySite(actualUrl)) {
        found = actualUrl;
      }
    });

    return found;
  } catch { return null; }
}

// ─── Source 5 : Website contact extractor ────────────────────────────────────

const CONTACT_PATHS = [
  "/contact", "/contacts", "/nous-contacter", "/kontakt", "/contact-us",
  "/a-propos", "/about", "/impressum", "/imprint", "/equipe", "/team",
  "/fr/contact", "/de/kontakt", "/fr/a-propos",
];

async function extractContactFromWebsite(siteUrl: string): Promise<{
  email?: string; telephone?: string; instagram?: string; linkedin?: string;
  tailleEquipe?: number; anneeCreation?: number;
}> {
  const result: {
    email?: string; telephone?: string; instagram?: string; linkedin?: string;
    tailleEquipe?: number; anneeCreation?: number;
  } = {};

  let baseUrl: string;
  try {
    const u = new URL(siteUrl.startsWith("http") ? siteUrl : `https://${siteUrl}`);
    baseUrl = `${u.protocol}//${u.host}`;
  } catch { return result; }

  const homePage = await fetchHtml(baseUrl);
  if (!homePage) return result;

  function extractFromHtml(html: string) {
    // Emails (mailto prioritaire)
    const mailtoEmails = [...html.matchAll(/href="mailto:([^"?]+)/gi)].map((m) => m[1].trim());
    const textEmails = [...html.matchAll(EMAIL_RE)].map((m) => m[1]);
    const allEmails = [...new Set([...mailtoEmails, ...textEmails])].filter(isValidEmail);
    if (!result.email && allEmails[0]) result.email = allEmails[0];

    // Téléphones (tel: href prioritaire)
    const telHrefs = [...html.matchAll(/href="tel:([^"]+)/gi)].map((m) => m[1].trim());
    const textTels = [...html.matchAll(PHONE_RE)].map((m) => m[0].trim());
    const allTels = [...new Set([...telHrefs, ...textTels])].map(normalizePhone).filter(isValidPhone);
    if (!result.telephone && allTels[0]) result.telephone = allTels[0];

    // Taille équipe
    if (!result.tailleEquipe) {
      const teamMatch = html.match(/\b(\d{1,3})\s+(?:collaborateurs?|employés?|mitarbeiter|personnes?)\b/i);
      if (teamMatch) {
        const n = parseInt(teamMatch[1], 10);
        if (n >= 1 && n <= 500) result.tailleEquipe = n;
      }
    }

    // Année fondation
    if (!result.anneeCreation) {
      const yearMatch = html.match(YEAR_RE);
      if (yearMatch?.[1]) {
        const y = parseInt(yearMatch[1], 10);
        if (y >= 1850 && y <= new Date().getFullYear()) result.anneeCreation = y;
      }
    }
  }

  const $ = cheerio.load(homePage);

  // Réseaux sociaux
  result.instagram = $('a[href*="instagram.com/"]').first().attr("href");
  result.linkedin = $('a[href*="linkedin.com/company/"]').first().attr("href");

  extractFromHtml(homePage);

  if (result.email && result.telephone) return result;

  // Trouver les liens de contact dans la nav
  const contactLinks: string[] = [];
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (CONTACT_PATHS.some((p) => href.toLowerCase().includes(p))) {
      try { contactLinks.push(new URL(href, baseUrl).href); } catch { /* skip */ }
    }
  });

  // Fallback : essayer les paths standards
  if (contactLinks.length === 0) {
    contactLinks.push(...CONTACT_PATHS.slice(0, 3).map((p) => `${baseUrl}${p}`));
  }

  for (const pageUrl of [...new Set(contactLinks)].slice(0, 3)) {
    if (result.email && result.telephone && result.tailleEquipe) break;
    const html = await fetchHtml(pageUrl, 8000);
    if (html) extractFromHtml(html);
  }

  return result;
}

// ─── enrichOne ────────────────────────────────────────────────────────────────

export async function enrichOne(
  prospect: ProspectInput,
  prisma: { prospect: { update: (args: { where: { id: string }; data: EnrichUpdate }) => Promise<unknown> } }
): Promise<EnrichResult> {
  const update: EnrichUpdate = {};
  const found: string[] = [];

  const needsAddress = !prospect.adresse || !prospect.codePostal;
  const needsPhone = !prospect.telephone;
  const needsWeb = !prospect.siteWeb;
  const ville = prospect.ville ?? "";

  // ── Phase 1 : sources répertoires (parallèles) ──────────────────────────────
  const [zefixResult, localChResult, annuaireResult] = await Promise.all([
    // Zefix : adresse officielle
    needsAddress
      ? (prospect.uid
          ? fetchZefixDetail(prospect.uid).then((d) => d ? { ...d, uid: prospect.uid! } : null)
          : zefixSearchAndDetail(prospect.nomEntreprise, prospect.ville))
      : Promise.resolve(null),

    // local.ch : téléphone + site
    ville ? searchLocalCh(prospect.nomEntreprise, ville) : Promise.resolve(null),

    // annuaire.ch : fallback téléphone + site
    ville ? searchAnnuaire(prospect.nomEntreprise, ville) : Promise.resolve(null),
  ]);

  // Appliquer Zefix
  if (zefixResult) {
    if (zefixResult.uid && !prospect.uid) { update.uid = zefixResult.uid; found.push("uid"); }
    if (zefixResult.adresse && !prospect.adresse) { update.adresse = zefixResult.adresse; found.push("adresse"); }
    if (zefixResult.codePostal && !prospect.codePostal) { update.codePostal = zefixResult.codePostal; found.push("codePostal"); }
    if (zefixResult.ville && !prospect.ville) { update.ville = zefixResult.ville; found.push("ville"); }
  }

  // Appliquer local.ch (prioritaire sur annuaire.ch)
  if (localChResult?.telephone && needsPhone) { update.telephone = localChResult.telephone; found.push("telephone"); }
  if (localChResult?.siteWeb && needsWeb) { update.siteWeb = localChResult.siteWeb; found.push("siteWeb"); }
  if (localChResult?.adresse && !prospect.adresse && !update.adresse) { update.adresse = localChResult.adresse; found.push("adresse"); }

  // Appliquer annuaire.ch si local.ch n'a rien trouvé
  if (annuaireResult?.telephone && !update.telephone && needsPhone) { update.telephone = annuaireResult.telephone; found.push("telephone(ann.)"); }
  if (annuaireResult?.siteWeb && !update.siteWeb && needsWeb) { update.siteWeb = annuaireResult.siteWeb; found.push("siteWeb(ann.)"); }

  // ── Phase 2 : découverte du site web via DuckDuckGo ──────────────────────────
  const siteUrlAfterPhase1 = update.siteWeb ?? prospect.siteWeb;
  if (!siteUrlAfterPhase1 && ville) {
    const discovered = await discoverWebsite(prospect.nomEntreprise, ville);
    if (discovered) { update.siteWeb = discovered; found.push("siteWeb(ddg)"); }
  }

  // ── Phase 3 : scraping du site web ───────────────────────────────────────────
  const siteUrl = update.siteWeb ?? prospect.siteWeb;
  if (siteUrl) {
    const web = await extractContactFromWebsite(siteUrl);

    if (web.email && !prospect.email) { update.email = web.email; found.push("email"); }
    if (web.telephone && !prospect.telephone && !update.telephone) { update.telephone = web.telephone; found.push("telephone(web)"); }
    if (web.instagram && !prospect.instagram) { update.instagram = web.instagram; found.push("instagram"); }
    if (web.linkedin && !prospect.linkedinEntreprise) { update.linkedinEntreprise = web.linkedin; found.push("linkedin"); }
    if (web.tailleEquipe && !prospect.tailleEquipe) { update.tailleEquipe = web.tailleEquipe; found.push("tailleEquipe"); }
    if (web.anneeCreation && !prospect.anneeCreation) { update.anneeCreation = web.anneeCreation; found.push("anneeCreation"); }
  }

  // ── Mise à jour DB ─────────────────────────────────────────────────────────
  if (Object.keys(update).length > 0) {
    update.enrichedAt = new Date();
    await prisma.prospect.update({ where: { id: prospect.id }, data: update });
    return { updated: 1, fields: found };
  }

  return { updated: 0, fields: [] };
}

// ─── lookupProspect : lookup sans sauvegarde DB (pour preview) ───────────────

export interface LookupResult extends EnrichUpdate {
  /** Titre de la page web si trouvé */
  siteTitle?: string;
  /** Description meta de la page web */
  siteDescription?: string;
}

export async function lookupProspect(input: {
  nomEntreprise: string;
  ville?: string | null;
  codePostal?: string | null;
  adresse?: string | null;
  telephone?: string | null;
  email?: string | null;
  siteWeb?: string | null;
  uid?: string | null;
}): Promise<LookupResult> {
  const result: LookupResult = {};
  const ville = input.ville ?? "";

  // Phase 1 : répertoires en parallèle
  const [zefixResult, localChResult, annuaireResult] = await Promise.all([
    !input.adresse
      ? (input.uid
          ? fetchZefixDetail(input.uid).then((d) => d ? { ...d, uid: input.uid! } : null)
          : zefixSearchAndDetail(input.nomEntreprise, input.ville ?? null))
      : Promise.resolve(null),
    ville ? searchLocalCh(input.nomEntreprise, ville) : Promise.resolve(null),
    ville ? searchAnnuaire(input.nomEntreprise, ville) : Promise.resolve(null),
  ]);

  if (zefixResult) {
    if (zefixResult.uid && !input.uid) result.uid = zefixResult.uid;
    if (zefixResult.adresse && !input.adresse) result.adresse = zefixResult.adresse;
    if (zefixResult.codePostal && !input.codePostal) result.codePostal = zefixResult.codePostal;
    if (zefixResult.ville && !input.ville) result.ville = zefixResult.ville;
  }

  const needsPhone = !input.telephone;
  const needsWeb = !input.siteWeb;
  if (localChResult?.telephone && needsPhone) result.telephone = localChResult.telephone;
  if (localChResult?.siteWeb && needsWeb) result.siteWeb = localChResult.siteWeb;
  if (localChResult?.adresse && !input.adresse && !result.adresse) result.adresse = localChResult.adresse;
  if (annuaireResult?.telephone && !result.telephone && needsPhone) result.telephone = annuaireResult.telephone;
  if (annuaireResult?.siteWeb && !result.siteWeb && needsWeb) result.siteWeb = annuaireResult.siteWeb;

  // Phase 2 : découverte site web
  const siteUrl = result.siteWeb ?? input.siteWeb;
  if (!siteUrl && ville) {
    const discovered = await discoverWebsite(input.nomEntreprise, ville);
    if (discovered) result.siteWeb = discovered;
  }

  // Phase 3 : scraping site web
  const finalSite = result.siteWeb ?? input.siteWeb;
  if (finalSite) {
    const web = await extractContactFromWebsite(finalSite);
    if (web.email && !input.email) result.email = web.email;
    if (web.telephone && !input.telephone && !result.telephone) result.telephone = web.telephone;
    if (web.instagram) result.instagram = web.instagram;
    if (web.linkedin) result.linkedinEntreprise = web.linkedin;
    if (web.tailleEquipe) result.tailleEquipe = web.tailleEquipe;
    if (web.anneeCreation) result.anneeCreation = web.anneeCreation;

    // Méta de la page d'accueil
    try {
      const homeHtml = await fetchHtml(finalSite, 8000);
      if (homeHtml) {
        const $ = cheerio.load(homeHtml);
        const title = $("title").first().text().trim();
        const desc = $('meta[name="description"]').attr("content")?.trim()
          ?? $('meta[property="og:description"]').attr("content")?.trim();
        if (title) result.siteTitle = title;
        if (desc) result.siteDescription = desc;
      }
    } catch { /* ignore */ }
  }

  return result;
}

// ─── Calcul de complétude (0–100) ────────────────────────────────────────────

export function computeCompletude(p: {
  telephone: string | null;
  email: string | null;
  siteWeb: string | null;
  adresse: string | null;
  instagram: string | null;
  linkedinEntreprise: string | null;
  tailleEquipe: number | null;
  anneeCreation: number | null;
}): number {
  const checks = [
    { v: p.telephone,          w: 25 },
    { v: p.email,              w: 25 },
    { v: p.siteWeb,            w: 20 },
    { v: p.adresse,            w: 15 },
    { v: p.instagram,          w: 8  },
    { v: p.linkedinEntreprise, w: 4  },
    { v: p.tailleEquipe,       w: 2  },
    { v: p.anneeCreation,      w: 1  },
  ];
  return checks.reduce((sum, c) => sum + (c.v ? c.w : 0), 0);
}
