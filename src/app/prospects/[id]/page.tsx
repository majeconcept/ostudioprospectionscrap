export const dynamic = "force-dynamic";

import { getProspect, deleteProspect } from "@/lib/actions";
import { notFound } from "next/navigation";
import {
  PROSPECT_TYPES,
  PIPELINE_STATUSES,
  SPECIALISATIONS,
  NOTE_TYPES,
  getTypeColor,
  getPipelineColor,
} from "@/lib/constants";
import { getScoreColor, getScoreLabel } from "@/lib/scoring";
import { ScoreBadge, ScoreSeuilBadge } from "@/components/score-badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { AddNoteForm } from "@/components/add-note-form";
import { StatusChanger } from "@/components/status-changer";
import { EnrichButton } from "@/components/enrich-button";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Mail,
  Globe,
  ExternalLink,
  Trash2,
  User,
  StickyNote,
} from "lucide-react";
import Link from "next/link";

export default async function ProspectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prospect = await getProspect(id);

  if (!prospect) {
    notFound();
  }

  const deleteWithId = deleteProspect.bind(null, prospect.id);

  return (
    <div className="p-6 space-y-6">
      {/* Back link */}
      <Link
        href="/prospects"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux prospects
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">
              {prospect.nomEntreprise}
            </h1>
            <Badge variant="outline" className={getTypeColor(prospect.type)}>
              {PROSPECT_TYPES[prospect.type]}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            {prospect.ville && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {prospect.ville}
              </span>
            )}
            <span className="font-mono text-xs">
              Ajout&eacute; le{" "}
              {new Date(prospect.creeLe).toLocaleDateString("fr-CH")}
            </span>
          </div>
        </div>
        <div className="text-right flex flex-col items-end gap-1.5">
          <ScoreBadge
            id={prospect.id}
            score={prospect.scoreQualification ?? prospect.score}
            scoreManual={prospect.scoreManual ?? false}
            type="prospect"
          />
          <ScoreSeuilBadge score={prospect.scoreQualification ?? prospect.score} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Info card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Address */}
              {(prospect.adresse || prospect.ville || prospect.codePostal) && (
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                  <div className="text-sm">
                    {prospect.adresse && <div>{prospect.adresse}</div>}
                    <div>
                      {prospect.codePostal} {prospect.ville}
                    </div>
                  </div>
                </div>
              )}

              {/* Contact */}
              {prospect.telephone && (
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-mono">{prospect.telephone}</span>
                </div>
              )}
              {prospect.email && (
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={`mailto:${prospect.email}`}
                    className="text-sm hover:underline"
                  >
                    {prospect.email}
                  </a>
                </div>
              )}

              {/* Web */}
              {prospect.siteWeb && (
                <div className="flex items-center gap-3">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={prospect.siteWeb}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm hover:underline"
                  >
                    {prospect.siteWeb}
                  </a>
                </div>
              )}
              {prospect.instagram && (
                <div className="flex items-center gap-3">
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{prospect.instagram}</span>
                </div>
              )}
              {prospect.linkedinEntreprise && (
                <div className="flex items-center gap-3">
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                  <a
                    href={prospect.linkedinEntreprise}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm hover:underline"
                  >
                    LinkedIn
                  </a>
                </div>
              )}

              {/* Specialisations */}
              {prospect.specialisations.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">
                      Sp&eacute;cialisations
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {prospect.specialisations.map((s) => (
                        <Badge key={s} variant="secondary" className="text-xs">
                          {SPECIALISATIONS[s as keyof typeof SPECIALISATIONS] ?? s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Contacts card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                Contacts
                <Badge variant="secondary" className="font-mono ml-1">
                  {prospect.contacts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {prospect.contacts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Aucun contact enregistr&eacute;.
                </p>
              ) : (
                <div className="space-y-3">
                  {prospect.contacts.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between border border-border rounded-md p-3"
                    >
                      <div>
                        <p className="font-medium text-sm">{c.nom}</p>
                        {c.role && (
                          <p className="text-xs text-muted-foreground">
                            {c.role}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {c.email && <span>{c.email}</span>}
                        {c.telephone && (
                          <span className="font-mono">{c.telephone}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Notes card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <StickyNote className="h-4 w-4" />
                Notes
                <Badge variant="secondary" className="font-mono ml-1">
                  {prospect.notes.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <AddNoteForm prospectId={prospect.id} />

              {prospect.notes.length > 0 && <Separator />}

              <div className="space-y-3">
                {prospect.notes.map((n) => (
                  <div
                    key={n.id}
                    className="border border-border rounded-md p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">
                        {NOTE_TYPES[n.type as keyof typeof NOTE_TYPES] ?? n.type}
                      </Badge>
                      <span className="text-xs text-muted-foreground font-mono">
                        {new Date(n.creeLe).toLocaleDateString("fr-CH")}
                      </span>
                    </div>
                    <p className="text-sm whitespace-pre-wrap">{n.contenu}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column (1/3) */}
        <div className="space-y-6">
          {/* Pipeline status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pipeline</CardTitle>
              <CardDescription>
                Statut actuel :{" "}
                <Badge
                  className={`${getPipelineColor(prospect.statutPipeline)} text-white border-0`}
                >
                  {PIPELINE_STATUSES[prospect.statutPipeline]}
                </Badge>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StatusChanger
                prospectId={prospect.id}
                currentStatus={prospect.statutPipeline}
              />
            </CardContent>
          </Card>

          {/* Score breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Score</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2 mb-3">
                <span
                  className={`text-4xl font-bold font-mono ${getScoreColor(prospect.score)}`}
                >
                  {prospect.score}
                </span>
                <span className="text-sm text-muted-foreground">/ 100</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {getScoreLabel(prospect.score)} &mdash; Calcul&eacute; selon la taille de
                l&apos;&eacute;quipe, les sp&eacute;cialisations, la pr&eacute;sence web, la
                proximit&eacute; et les projets d&eacute;tect&eacute;s.
              </p>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <EnrichButton prospectId={prospect.id} />
              <form action={deleteWithId}>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer ce prospect
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
