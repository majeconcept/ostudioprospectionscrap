/**
 * Coordonnées GPS des principales communes de Suisse romande.
 * Étend `vd-coords.ts` avec GE, FR, NE, VS, JU + cantons alémaniques limitrophes.
 *
 * Utilisé pour la recherche Google Places (locationBias / locationRestriction).
 */

import { VD_COORDS } from "./vd-coords";

const GE_COORDS: Record<string, [number, number]> = {
  // Genève + agglomération
  "geneve": [46.2044, 6.1432],
  "genève": [46.2044, 6.1432],
  "carouge": [46.1825, 6.1399],
  "lancy": [46.1881, 6.1230],
  "vernier": [46.2169, 6.0856],
  "meyrin": [46.2280, 6.0759],
  "onex": [46.1855, 6.1019],
  "thonex": [46.1957, 6.1957],
  "plan-les-ouates": [46.1670, 6.1209],
  "chêne-bougeries": [46.1979, 6.1893],
  "chene-bougeries": [46.1979, 6.1893],
  "chêne-bourg": [46.1953, 6.2032],
  "chene-bourg": [46.1953, 6.2032],
  "veyrier": [46.1665, 6.1814],
  "bernex": [46.1816, 6.0820],
  "confignon": [46.1746, 6.0915],
  "puplinge": [46.2049, 6.2243],
  "satigny": [46.2128, 6.0327],
  "versoix": [46.2839, 6.1685],
  "anières": [46.2784, 6.2360],
  "anieres": [46.2784, 6.2360],
  "collonge-bellerive": [46.2496, 6.2074],
  "cologny": [46.2218, 6.1796],
  "vandœuvres": [46.2275, 6.2025],
  "vandoeuvres": [46.2275, 6.2025],
  "perly-certoux": [46.1577, 6.0975],
  "troinex": [46.1647, 6.1493],
  "russin": [46.1894, 6.0316],
  "dardagny": [46.1969, 5.9982],
  "avusy": [46.1495, 6.0345],
  "soral": [46.1502, 6.0656],
  "laconnex": [46.1601, 6.0628],
  "chancy": [46.1456, 5.9824],
};

const FR_COORDS: Record<string, [number, number]> = {
  // Fribourg (parties romandes)
  "fribourg": [46.8059, 7.1612],
  "freiburg": [46.8059, 7.1612],
  "bulle": [46.6195, 7.0571],
  "villars-sur-glâne": [46.7958, 7.1306],
  "villars-sur-glane": [46.7958, 7.1306],
  "marly": [46.7758, 7.1707],
  "givisiez": [46.8129, 7.1417],
  "granges-paccot": [46.8154, 7.1556],
  "düdingen": [46.8479, 7.1981],
  "dudingen": [46.8479, 7.1981],
  "guin": [46.8479, 7.1981],
  "estavayer-le-lac": [46.8533, 6.8453],
  "romont": [46.6961, 6.9116],
  "châtel-saint-denis": [46.5269, 6.8989],
  "chatel-saint-denis": [46.5269, 6.8989],
  "gruyères": [46.5836, 7.0844],
  "gruyeres": [46.5836, 7.0844],
  "broc": [46.6033, 7.0975],
  "tafers": [46.8164, 7.2206],
  "morat": [46.9286, 7.1153],
  "murten": [46.9286, 7.1153],
};

const NE_COORDS: Record<string, [number, number]> = {
  "neuchâtel": [46.9931, 6.9311],
  "neuchatel": [46.9931, 6.9311],
  "la chaux-de-fonds": [47.1042, 6.8264],
  "le locle": [47.0589, 6.7470],
  "peseux": [46.9911, 6.8842],
  "boudry": [46.9531, 6.8389],
  "colombier": [46.9686, 6.8714],
  "cortaillod": [46.9425, 6.8517],
  "marin-epagnier": [47.0089, 7.0011],
  "saint-blaise": [47.0192, 6.9817],
  "hauterive": [47.0067, 6.9678],
  "bevaix": [46.9333, 6.7864],
  "couvet": [46.9272, 6.6325],
  "fleurier": [46.8989, 6.5797],
  "val-de-travers": [46.9272, 6.6325],
  "val-de-ruz": [47.0644, 6.9008],
  "cernier": [47.0631, 6.9028],
};

const VS_COORDS: Record<string, [number, number]> = {
  // Valais romand uniquement
  "sion": [46.2270, 7.3596],
  "sitten": [46.2270, 7.3596],
  "martigny": [46.1019, 7.0728],
  "monthey": [46.2549, 6.9554],
  "sierre": [46.2918, 7.5365],
  "saint-maurice": [46.2186, 7.0019],
  "vouvry": [46.3406, 6.8869],
  "collombey-muraz": [46.2660, 6.9436],
  "vétroz": [46.2189, 7.2786],
  "vetroz": [46.2189, 7.2786],
  "conthey": [46.2197, 7.3081],
  "ardon": [46.2089, 7.2628],
  "saxon": [46.1492, 7.1789],
  "fully": [46.1397, 7.1117],
  "leytron": [46.1894, 7.2089],
  "chamoson": [46.2017, 7.2247],
  "savièse": [46.2542, 7.3411],
  "saviese": [46.2542, 7.3411],
  "salins": [46.2042, 7.3417],
  "hérémence": [46.1958, 7.4147],
  "heremence": [46.1958, 7.4147],
  "evolène": [46.1117, 7.5042],
  "evolene": [46.1117, 7.5042],
  "verbier": [46.0967, 7.2289],
  "crans-montana": [46.3128, 7.4828],
  "anzère": [46.2867, 7.4047],
  "anzere": [46.2867, 7.4047],
  "champéry": [46.1786, 6.8717],
  "champery": [46.1786, 6.8717],
  "morgins": [46.2447, 6.8553],
  "torgon": [46.3056, 6.8567],
};

const JU_COORDS: Record<string, [number, number]> = {
  "delémont": [47.3653, 7.3439],
  "delemont": [47.3653, 7.3439],
  "porrentruy": [47.4156, 7.0775],
  "saignelégier": [47.2553, 6.9942],
  "saignelegier": [47.2553, 6.9942],
  "bassecourt": [47.3389, 7.2444],
  "courrendlin": [47.3469, 7.3789],
  "courroux": [47.3622, 7.3739],
  "le noirmont": [47.2336, 6.9489],
  "courtételle": [47.3464, 7.3192],
  "courtetelle": [47.3464, 7.3192],
  "alle": [47.4308, 7.1283],
  "boncourt": [47.4922, 7.0431],
};

// Bilingues / limitrophes utiles (Berne FR, etc.)
const BILINGUES_COORDS: Record<string, [number, number]> = {
  "bienne": [47.1368, 7.2467],
  "biel": [47.1368, 7.2467],
  "biel/bienne": [47.1368, 7.2467],
  "berne": [46.9480, 7.4474],
  "bern": [46.9480, 7.4474],
  "moutier": [47.2789, 7.3712],
  "tavannes": [47.2236, 7.1958],
  "tramelan": [47.2247, 7.1064],
  "saint-imier": [47.1531, 6.9889],
};

// Centres des cantons (fallback si ville non trouvée)
const CANTON_CENTERS: Record<string, [number, number]> = {
  VD: [46.5613, 6.5400],
  GE: [46.2044, 6.1432],
  FR: [46.8059, 7.1612],
  NE: [46.9931, 6.9311],
  VS: [46.2270, 7.3596],
  JU: [47.3653, 7.3439],
  BE: [46.9480, 7.4474],
};

export const SR_COORDS: Record<string, [number, number]> = {
  ...VD_COORDS,
  ...GE_COORDS,
  ...FR_COORDS,
  ...NE_COORDS,
  ...VS_COORDS,
  ...JU_COORDS,
  ...BILINGUES_COORDS,
};

/**
 * Récupère les coordonnées d'une ville SR.
 * Recherche exacte d'abord, puis match partiel (préfixe), puis null.
 */
export function getCoords(ville: string | null | undefined): [number, number] | null {
  if (!ville) return null;
  const key = ville.trim().toLowerCase();
  if (SR_COORDS[key]) return SR_COORDS[key];
  const entry = Object.entries(SR_COORDS).find(
    ([k]) => k.startsWith(key) || key.startsWith(k),
  );
  return entry ? entry[1] : null;
}

/**
 * Récupère les coordonnées avec fallback sur le centre du canton.
 * Toujours retourne un point.
 */
export function getCoordsOrCantonCenter(
  ville: string | null | undefined,
  canton: string,
): [number, number] {
  return getCoords(ville) ?? CANTON_CENTERS[canton] ?? CANTON_CENTERS.VD;
}

/**
 * Détermine la langue par défaut pour un canton.
 */
export function langueForCanton(canton: string): "fr" | "de" | "it" {
  const fr = ["VD", "GE", "NE", "JU", "FR", "VS"];
  if (fr.includes(canton)) return "fr";
  if (canton === "TI") return "it";
  return "de";
}
