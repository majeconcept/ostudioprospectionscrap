import { notFound } from "next/navigation";
import { getCandidat, approveCandidat, rejectCandidat } from "@/lib/actions";
import { lookupProspect } from "@/lib/enrich";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CheckCircle, XCircle, ArrowLeft,
  Phone, Mail, Globe, MapPin, Building2,
  Users, Calendar,
  ExternalLink, Hash,
} from "lucide-react";
import Link from "next/link";
import { SOURCES } from "@/lib/constants";
import { ScoreBadge, ScoreSeuilBadge } from "@/components/score-badge";

function Row({ icon, label, value, href }: {
  icon: React.ReactNode;
  label: string;
  value: string | number | null | undefined;
  href?: string;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border last:border-0">
      <span className="mt-0.5 text-muted-foreground shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer"
             className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1 break-all">
            {String(value)}
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        ) : (
          <p className="text-sm font-medium break-words">{String(value)}</p>
        )}
      </div>
    </div>
  );
}

function MaybeRow({ icon, label, known, found }: {
  icon: React.ReactNode;
  label: string;
  known: string | number | null | undefined;
  found: string | number | null | undefined;
  href?: string;
}) {
  const value = known ?? found;
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border last:border-0">
      <span className="mt-0.5 text-muted-foreground shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-xs text-muted-foreground">{label}</p>
          {!known && found && (
            <Badge variant="outline" className="text-xs h-4 px-1 text-amber-400 border-amber-500/30 bg-amber-500/10">
              trouvé
            </Badge>
          )}
        </div>
        <p className="text-sm font-medium break-words">{String(value)}</p>
      </div>
    </div>
  );
}

function LinkRow({ icon, label, known, found }: {
  icon: React.ReactNode;
  label: string;
  known: string | null | undefined;
  found: string | null | undefined;
}) {
  const value = known ?? found;
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border last:border-0">
      <span className="mt-0.5 text-muted-foreground shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-xs text-muted-foreground">{label}</p>
          {!known && found && (
            <Badge variant="outline" className="text-xs h-4 px-1 text-amber-400 border-amber-500/30 bg-amber-500/10">
              trouvé
            </Badge>
          )}
        </div>
        <a href={value.startsWith("http") ? value : `https://${value}`}
           target="_blank" rel="noopener noreferrer"
           className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1 break-all">
          {value}
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      </div>
    </div>
  );
}

const STATUT_COLORS: Record<string, string> = {
  en_attente: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  approuve:   "bg-green-500/20 text-green-400 border-green-500/30",
  rejete:     "bg-red-500/20 text-red-400 border-red-500/30",
};

const STATUT_LABELS: Record<string, string> = {
  en_attente: "En attente",
  approuve:   "Approuvé",
  rejete:     "Rejeté",
};

export default async function CandidatDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const candidat = await getCandidat(id);
  if (!candidat) notFound();

  // Enrichissement lookup (sans sauvegarde DB)
  const enriched = await lookupProspect({
    nomEntreprise: candidat.nomEntreprise,
    ville: candidat.ville,
    codePostal: candidat.codePostal,
    adresse: candidat.adresse,
    telephone: candidat.telephone,
    email: candidat.email,
    siteWeb: candidat.siteWeb,
  });

  const displaySite = candidat.siteWeb ?? enriched.siteWeb;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/queue" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold tracking-tight truncate">{candidat.nomEntreprise}</h1>
            {candidat.type && (
              <Badge variant="outline" className="text-xs shrink-0">{candidat.type}</Badge>
            )}
            <Badge variant="outline" className={`text-xs shrink-0 ${STATUT_COLORS[candidat.statut] ?? ""}`}>
              {STATUT_LABELS[candidat.statut] ?? candidat.statut}
            </Badge>
            <ScoreBadge
              id={candidat.id}
              score={candidat.matchScore != null ? Math.round(candidat.matchScore) : null}
              scoreManual={candidat.scoreManual ?? false}
              type="candidat"
            />
            {candidat.matchScore != null && (
              <ScoreSeuilBadge score={Math.round(candidat.matchScore)} />
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {[candidat.ville, candidat.canton].filter(Boolean).join(", ")} ·{" "}
            Source : {SOURCES[candidat.source as keyof typeof SOURCES] ?? candidat.source} ·{" "}
            Scrappé le {new Date(candidat.scrapedAt).toLocaleDateString("fr-CH")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Contacts */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Contacts</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <MaybeRow icon={<Phone className="h-4 w-4" />} label="Téléphone"
              known={candidat.telephone} found={enriched.telephone} />
            <MaybeRow icon={<Mail className="h-4 w-4" />} label="Email"
              known={candidat.email} found={enriched.email} />
            {(candidat.siteWeb || enriched.siteWeb) && (
              <LinkRow icon={<Globe className="h-4 w-4" />} label="Site web"
                known={candidat.siteWeb} found={enriched.siteWeb} />
            )}
            {(enriched.instagram) && (
              <LinkRow icon={<Globe className="h-4 w-4" />} label="Instagram"
                known={null} found={enriched.instagram} />
            )}
            {(enriched.linkedinEntreprise) && (
              <LinkRow icon={<Globe className="h-4 w-4" />} label="LinkedIn"
                known={null} found={enriched.linkedinEntreprise} />
            )}
            {!candidat.telephone && !enriched.telephone &&
             !candidat.email && !enriched.email &&
             !candidat.siteWeb && !enriched.siteWeb && (
              <p className="text-xs text-muted-foreground py-2">Aucun contact trouvé</p>
            )}
          </CardContent>
        </Card>

        {/* Adresse & infos */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Localisation & infos</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <MaybeRow icon={<MapPin className="h-4 w-4" />} label="Adresse"
              known={candidat.adresse} found={enriched.adresse} />
            <MaybeRow icon={<MapPin className="h-4 w-4" />} label="Code postal"
              known={candidat.codePostal} found={enriched.codePostal} />
            <Row icon={<Building2 className="h-4 w-4" />} label="Ville"
              value={candidat.ville ?? enriched.ville} />
            <Row icon={<Building2 className="h-4 w-4" />} label="Canton"
              value={candidat.canton} />
            {enriched.uid && (
              <Row icon={<Hash className="h-4 w-4" />} label="CHE (Zefix)"
                value={enriched.uid}
                href={`https://www.zefix.ch/fr/search/entity/list?name=${encodeURIComponent(candidat.nomEntreprise)}`} />
            )}
            {enriched.tailleEquipe && (
              <Row icon={<Users className="h-4 w-4" />} label="Taille équipe"
                value={`~${enriched.tailleEquipe} personnes`} />
            )}
            {enriched.anneeCreation && (
              <Row icon={<Calendar className="h-4 w-4" />} label="Fondée en"
                value={enriched.anneeCreation} />
            )}
          </CardContent>
        </Card>

        {/* Aperçu site web */}
        {displaySite && (
          <Card className="md:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Globe className="h-4 w-4" />
                Aperçu site web
                {!candidat.siteWeb && enriched.siteWeb && (
                  <Badge variant="outline" className="text-xs h-4 px-1 text-amber-400 border-amber-500/30 bg-amber-500/10">
                    trouvé
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <a href={displaySite} target="_blank" rel="noopener noreferrer"
                 className="text-sm text-primary hover:underline inline-flex items-center gap-1 break-all">
                {displaySite}
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
              {enriched.siteTitle && (
                <p className="text-sm font-medium">{enriched.siteTitle}</p>
              )}
              {enriched.siteDescription && (
                <p className="text-sm text-muted-foreground leading-relaxed">{enriched.siteDescription}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Source raw data */}
        {candidat.sourceUrl && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Source originale</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <a href={candidat.sourceUrl} target="_blank" rel="noopener noreferrer"
                 className="text-xs text-primary hover:underline inline-flex items-center gap-1 break-all">
                {candidat.sourceUrl}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Actions */}
      {candidat.statut === "en_attente" && (
        <div className="flex items-center gap-3 pt-2 border-t border-border">
          <form action={async () => { "use server"; await approveCandidat(id); }}>
            <Button type="submit"
              className="bg-green-600 hover:bg-green-500 text-white border-0">
              <CheckCircle className="h-4 w-4 mr-2" />
              Approuver comme prospect
            </Button>
          </form>
          <form action={async () => { "use server"; await rejectCandidat(id); }}>
            <Button type="submit" variant="destructive">
              <XCircle className="h-4 w-4 mr-2" />
              Rejeter
            </Button>
          </form>
          <Link href="/queue" className="text-sm text-muted-foreground hover:text-foreground ml-2">
            Retour à la file
          </Link>
        </div>
      )}
      {candidat.statut !== "en_attente" && (
        <div className="pt-2 border-t border-border">
          <Link href="/queue" className="text-sm text-muted-foreground hover:text-foreground">
            ← Retour à la file
          </Link>
        </div>
      )}
    </div>
  );
}
