/**
 * Zefix REST API — Détail d'une entreprise
 * https://www.zefix.ch/ZefixREST/api/v1/firm/{uid}.json
 *
 * Fournit : adresse officielle, code postal, description (but social)
 */

const BASE = "https://www.zefix.ch/ZefixREST/api/v1";
const DELAY = 300;

interface ZefixDetailAddress {
  street?: string;
  houseNumber?: string;
  city?: string;
  zip?: string;
}

interface ZefixDetailFirm {
  name?: string;
  uid?: string;
  address?: ZefixDetailAddress;
  purpose?: string;           // but social — utile pour détecter les spécialisations
  registrationDate?: string;
}

export interface ZefixDetailResult {
  adresse?: string;
  codePostal?: string;
  ville?: string;
  purpose?: string;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function fetchZefixDetail(uid: string): Promise<ZefixDetailResult | null> {
  // uid format: "CHE-123.456.789" → on encode les caractères spéciaux
  const encoded = encodeURIComponent(uid);

  try {
    await sleep(DELAY);
    const res = await fetch(`${BASE}/firm/${encoded}.json`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "ProspectVD/1.0",
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) return null;

    const data = (await res.json()) as ZefixDetailFirm;
    const addr = data.address;
    if (!addr) return null;

    const rue = [addr.street, addr.houseNumber].filter(Boolean).join(" ").trim() || undefined;

    return {
      adresse: rue || undefined,
      codePostal: addr.zip || undefined,
      ville: addr.city || undefined,
      purpose: data.purpose || undefined,
    };
  } catch {
    return null;
  }
}
