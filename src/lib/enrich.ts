/**
 * Enrichissement d'une fiche prospect — logique réutilisable
 * Importable depuis un Server Action ou un script CLI.
 */

import * as cheerio from "cheerio";

const ZEFIX_BASE = "https://www.zefix.ch/ZefixREST/api/v1";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface EnrichUpdate {
  adresse?: string;
  codePostal?: string;
  ville?: string;
  telephone?: string;
  email?: string;
  siteWeb?: string;
  instagram?: string;
  linkedinEntreprise?: string;
}

export interface EnrichResult {
  updated: number;
  fields: string[];
}

type ProspectInput = {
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
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("41") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+41${digits.slice(1)}`;
  return raw.trim();
}

// ─── Source 1 : Zefix detail ──────────────────────────────────────────────────

async function fetchZefixDetail(uid: string): Promise<{
  adresse?: string;
  codePostal?: string;
  ville?: string;
} | null> {
  try {
    await sleep(300);
    const res = await fetch(
      `${ZEFIX_BASE}/firm/${encodeURIComponent(uid)}.json`,
      {
        headers: { Accept: "application/json", "User-Agent": "ProspectVD/1.0" },
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) return null;
    const data = await res.json() as {
      address?: { street?: string; houseNumber?: string; zip?: string; city?: string };
    };
    const addr = data.address;
    if (!addr) return null;
    return {
      adresse: [addr.street, addr.houseNumber].filter(Boolean).join(" ") || undefined,
      codePostal: addr.zip || undefined,
      ville: addr.city || undefined,
    };
  } catch {
    return null;
  }
}

// ─── Source 2 : local.ch ─────────────────────────────────────────────────────

function parseJsonLd(html: string): { telephone?: string; siteWeb?: string; adresse?: string } {
  const result: { telephone?: string; siteWeb?: string; adresse?: string } = {};
  for (const match of html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const item = JSON.parse(match[1]);
      const d = Array.isArray(item) ? item[0] : item;
      if (d?.telephone) result.telephone = normalizePhone(d.telephone);
      if (d?.url) result.siteWeb = d.url;
      if (d?.address?.streetAddress) result.adresse = d.address.streetAddress;
    } catch { /* ignore */ }
  }
  return result;
}

async function searchLocalCh(name: string, ville: string): Promise<{
  telephone?: string;
  siteWeb?: string;
  adresse?: string;
} | null> {
  const url = `https://www.local.ch/fr/q?what=${encodeURIComponent(name)}&where=${encodeURIComponent(ville)}&lang=fr`;
  try {
    await sleep(500);
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "fr-CH,fr;q=0.9",
      },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    const ld = parseJsonLd(html);
    if (ld.telephone || ld.siteWeb) return ld;

    const $ = cheerio.load(html);
    const result: { telephone?: string; siteWeb?: string } = {};

    for (const sel of ['a[href^="tel:"]', '[itemprop="telephone"]', '[class*="phone"]']) {
      const el = $(sel).first();
      if (el.length) {
        const raw = el.attr("href")?.replace("tel:", "") ?? el.text();
        if (raw) { result.telephone = normalizePhone(raw); break; }
      }
    }
    for (const sel of ['a[href^="http"]:not([href*="local.ch"])', '[itemprop="url"]']) {
      const href = $(sel).first().attr("href");
      if (href && !href.includes("local.ch")) { result.siteWeb = href; break; }
    }

    return result.telephone || result.siteWeb ? result : null;
  } catch {
    return null;
  }
}

// ─── Source 3 : Website contact extractor ────────────────────────────────────

const EMAIL_RE = /\b([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})\b/g;
const PHONE_RE = /(?:\+41|0041|0)[\s\-.]?(?:\d{2})[\s\-.]?\d{3}[\s\-.]?\d{2}[\s\-.]?\d{2}/g;
const CONTACT_PATHS = ["/contact", "/nous-contacter", "/kontakt", "/impressum", "/about"];

async function fetchPage(url: string): Promise<string | null> {
  try {
    await sleep(400);
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
        Accept: "text/html",
        "Accept-Language": "fr-CH,fr;q=0.9,de;q=0.8",
      },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    if (!(res.headers.get("content-type") ?? "").includes("html")) return null;
    return res.text();
  } catch {
    return null;
  }
}

async function extractContactFromWebsite(siteUrl: string): Promise<{
  email?: string;
  telephone?: string;
  instagram?: string;
  linkedin?: string;
}> {
  const result: { email?: string; telephone?: string; instagram?: string; linkedin?: string } = {};

  let baseUrl: string;
  try {
    const u = new URL(siteUrl.startsWith("http") ? siteUrl : `https://${siteUrl}`);
    baseUrl = `${u.protocol}//${u.host}`;
  } catch {
    return result;
  }

  const homePage = await fetchPage(baseUrl);
  if (!homePage) return result;

  const $ = cheerio.load(homePage);

  // Réseaux sociaux depuis la home
  const igHref = $('a[href*="instagram.com"]').first().attr("href");
  if (igHref) result.instagram = igHref;
  const liHref = $('a[href*="linkedin.com/company"]').first().attr("href");
  if (liHref) result.linkedin = liHref;

  // Email + tel depuis la home
  const homeEmails = [...homePage.matchAll(EMAIL_RE)].map((m) => m[1]);
  const homeMailto = [...homePage.matchAll(/href="mailto:([^"?]+)/gi)].map((m) => m[1]);
  const homePhones = [...homePage.matchAll(PHONE_RE)].map((m) => m[0]);
  const homeTel = [...homePage.matchAll(/href="tel:([^"]+)/gi)].map((m) => m[1]);

  if (!result.email) result.email = [...homeMailto, ...homeEmails][0];
  if (!result.telephone) {
    const raw = [...homeTel, ...homePhones][0];
    if (raw) result.telephone = normalizePhone(raw);
  }

  if (result.email && result.telephone) return result;

  // Scanner max 2 pages contact
  const contactLinks: string[] = [];
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    if (CONTACT_PATHS.some((p) => href.toLowerCase().includes(p))) {
      try { contactLinks.push(new URL(href, baseUrl).href); } catch { /* ignore */ }
    }
  });

  const pagesToScan = [...new Set(contactLinks)].slice(0, 2);
  if (pagesToScan.length === 0) {
    pagesToScan.push(`${baseUrl}/contact`, `${baseUrl}/kontakt`);
  }

  for (const pageUrl of pagesToScan) {
    if (result.email && result.telephone) break;
    const html = await fetchPage(pageUrl);
    if (!html) continue;

    if (!result.email) {
      const e = [...html.matchAll(/href="mailto:([^"?]+)/gi)].map((m) => m[1])[0]
        ?? [...html.matchAll(EMAIL_RE)].map((m) => m[1])[0];
      if (e) result.email = e;
    }
    if (!result.telephone) {
      const t = [...html.matchAll(/href="tel:([^"]+)/gi)].map((m) => m[1])[0]
        ?? [...html.matchAll(PHONE_RE)].map((m) => m[0])[0];
      if (t) result.telephone = normalizePhone(t);
    }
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

  // 1. Zefix — recherche UID puis détail
  if (!prospect.adresse || !prospect.codePostal) {
    try {
      const searchRes = await fetch(`${ZEFIX_BASE}/firm/search.json`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "ProspectVD/1.0",
        },
        body: JSON.stringify({
          name: prospect.nomEntreprise,
          maxEntries: 3,
          languageKey: "fr",
          activeOnly: true,
          offset: 0,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (searchRes.ok) {
        const data = await searchRes.json() as {
          list?: Array<{ uid: string; name: string; legalSeat: string }>;
        };
        const match = data.list?.find(
          (f) =>
            f.name.toLowerCase() === prospect.nomEntreprise.toLowerCase() ||
            (prospect.ville && f.legalSeat.toLowerCase() === prospect.ville.toLowerCase())
        );
        if (match) {
          const detail = await fetchZefixDetail(match.uid);
          if (detail?.adresse && !prospect.adresse) { update.adresse = detail.adresse; found.push("adresse"); }
          if (detail?.codePostal && !prospect.codePostal) { update.codePostal = detail.codePostal; found.push("codePostal"); }
          if (detail?.ville && !prospect.ville) { update.ville = detail.ville; found.push("ville"); }
        }
      }
    } catch { /* Zefix indisponible */ }
  }

  // 2. local.ch — téléphone, site web
  if ((!prospect.telephone || !prospect.siteWeb) && prospect.ville) {
    const lc = await searchLocalCh(prospect.nomEntreprise, prospect.ville);
    if (lc?.telephone && !prospect.telephone) { update.telephone = lc.telephone; found.push("telephone"); }
    if (lc?.siteWeb && !prospect.siteWeb) { update.siteWeb = lc.siteWeb; found.push("siteWeb"); }
    if (lc?.adresse && !prospect.adresse && !update.adresse) { update.adresse = lc.adresse; found.push("adresse"); }
  }

  // 3. Site web — email, Instagram, LinkedIn
  const siteUrl = update.siteWeb ?? prospect.siteWeb;
  if (siteUrl) {
    const web = await extractContactFromWebsite(siteUrl);
    if (web.email && !prospect.email) { update.email = web.email; found.push("email"); }
    if (web.telephone && !prospect.telephone && !update.telephone) { update.telephone = web.telephone; found.push("telephone"); }
    if (web.instagram && !prospect.instagram) { update.instagram = web.instagram; found.push("instagram"); }
    if (web.linkedin && !prospect.linkedinEntreprise) { update.linkedinEntreprise = web.linkedin; found.push("linkedin"); }
  }

  if (Object.keys(update).length > 0) {
    await prisma.prospect.update({ where: { id: prospect.id }, data: update });
    return { updated: 1, fields: found };
  }

  return { updated: 0, fields: [] };
}
