export const PROSPECT_TYPES = {
  architecte: "Architecte",
  decorateur: "Décorateur",
  poseur: "Poseur",
  designer: "Designer",
  agenceur: "Agenceur",
  carreleur: "Carreleur",
  pme_tertiaire: "PME tertiaire",
} as const;

export const PIPELINE_STATUSES = {
  identifie: "Identifié",
  contacte: "Contacté",
  rdv: "RDV",
  echantillons: "Échantillons",
  chantier: "Chantier",
  actif: "Actif",
} as const;

export const PIPELINE_STATUS_ORDER = [
  "identifie",
  "contacte",
  "rdv",
  "echantillons",
  "chantier",
  "actif",
] as const;

export const SPECIALISATIONS = {
  residentiel_luxe: "Résidentiel luxe",
  hotellerie: "Hôtellerie",
  commercial: "Commercial",
  renovation: "Rénovation",
  neuf: "Neuf",
  bureaux: "Bureaux",
  public: "Public",
  avocats_notaires: "Avocats / notaires",
  fiduciaire: "Fiduciaire",
  fintech: "Fintech",
  biotech: "Biotech",
  agence_com: "Agence comm",
  conseil: "Conseil",
} as const;

export const SOURCES = {
  sia: "Registre SIA",
  local_ch: "local.ch",
  fao: "FAO",
  google: "Google",
  google_maps: "Google Maps",
  manual: "Manuel",
  referral: "Recommandation",
  places_api: "Google Places API",
  vsi_asai: "VSI.ASAI",
  moneyhouse: "Moneyhouse",
  houzz: "Houzz",
  linkedin: "LinkedIn",
} as const;

export const NOTE_TYPES = {
  note: "Note",
  appel: "Appel",
  email: "Email",
  rdv: "Rendez-vous",
} as const;

export function getPipelineColor(status: string): string {
  const colors: Record<string, string> = {
    identifie: "bg-zinc-600",
    contacte: "bg-blue-600",
    rdv: "bg-indigo-600",
    echantillons: "bg-purple-600",
    chantier: "bg-amber-600",
    actif: "bg-green-600",
  };
  return colors[status] ?? "bg-zinc-600";
}

export function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    architecte: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    decorateur: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    poseur: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    pme_tertiaire: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  };
  return colors[type] ?? "bg-zinc-500/20 text-zinc-400";
}
