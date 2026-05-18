export const dynamic = "force-dynamic";

import { getProspects } from "@/lib/actions";
import { computeCompletude } from "@/lib/enrich";
import {
  PROSPECT_TYPES,
  PIPELINE_STATUSES,
  SOURCES,
  getTypeColor,
  getPipelineColor,
} from "@/lib/constants";
import { getScoreColor, getTierColor } from "@/lib/scoring";
import { ProspectFilters } from "@/components/prospect-filters";
import { SortLink } from "@/components/sort-link";
import { ScoreBadge } from "@/components/score-badge";
import { Pager } from "@/components/pager";
import { Suspense } from "react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Users, Phone, Mail, Globe, MapPin } from "lucide-react";
import Link from "next/link";
import { ExportCsvButton } from "@/components/export-csv-button";

type SortCol = "nom" | "type" | "ville" | "canton" | "score" | "completude" | "date";
type SortOrder = "asc" | "desc";

function completudeDots(score: number) {
  const color =
    score >= 70 ? "bg-green-400" : score >= 40 ? "bg-yellow-400" : "bg-zinc-600";
  const filled = Math.round(score / 25); // 0–4 dots
  return (
    <span className="inline-flex gap-0.5" title={`${score}% complété`}>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={`w-1.5 h-1.5 rounded-full ${i < filled ? color : "bg-zinc-700"}`}
        />
      ))}
    </span>
  );
}

function infoIcons(p: {
  telephone: string | null;
  email: string | null;
  siteWeb: string | null;
  adresse: string | null;
}) {
  return (
    <span className="inline-flex gap-1.5">
      <Phone className={`h-3 w-3 ${p.telephone ? "text-green-400" : "text-zinc-700"}`} />
      <Mail className={`h-3 w-3 ${p.email ? "text-green-400" : "text-zinc-700"}`} />
      <Globe className={`h-3 w-3 ${p.siteWeb ? "text-green-400" : "text-zinc-700"}`} />
      <MapPin className={`h-3 w-3 ${p.adresse ? "text-green-400" : "text-zinc-700"}`} />
    </span>
  );
}

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string; statut?: string; q?: string; tier?: string;
    sort?: string; order?: string; page?: string;
  }>;
}) {
  const { type, statut, q, tier, sort, order, page: pageParam } = await searchParams;
  const sortCol = (sort as SortCol) ?? "score";
  const sortOrder: SortOrder = order === "desc" ? "desc" : "asc";
  const PAGE_SIZE = 50;
  const currentPage = Math.max(1, parseInt(pageParam ?? "1", 10));

  const raw = await getProspects({ type, statutPipeline: statut, q, tier });

  // Attacher le score de complétude
  const prospects = raw.map((p) => ({
    ...p,
    completude: computeCompletude(p),
  }));

  // Tri
  const sorted = [...prospects].sort((a, b) => {
    let cmp = 0;
    switch (sortCol) {
      case "nom":
        cmp = a.nomEntreprise.localeCompare(b.nomEntreprise, "fr");
        break;
      case "type":
        cmp = a.type.localeCompare(b.type, "fr");
        break;
      case "ville":
        cmp = (a.ville ?? "").localeCompare(b.ville ?? "", "fr");
        break;
      case "canton":
        cmp = a.canton.localeCompare(b.canton, "fr");
        break;
      case "score":
        cmp = a.score - b.score;
        break;
      case "completude":
        cmp = a.completude - b.completude;
        break;
      case "date":
        cmp = new Date(a.creeLe).getTime() - new Date(b.creeLe).getTime();
        break;
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const paged = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Prospects</h1>
          <Badge variant="secondary" className="font-mono">
            {sorted.length}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <ExportCsvButton type={type} statut={statut} q={q} tier={tier} />
          <Link
            href="/prospects/new"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium transition-colors hover:bg-primary/80"
          >
            <Plus className="h-4 w-4" />
            Ajouter
          </Link>
        </div>
      </div>

      <ProspectFilters
        currentType={type}
        currentStatut={statut}
        currentSearch={q}
        currentTier={tier}
      />

      <Suspense>
      <Card>
        <CardContent className="p-0">
          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Users className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">
                Aucun prospect trouv&eacute;.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortLink column="nom">Entreprise</SortLink>
                  </TableHead>
                  <TableHead>
                    <SortLink column="type">Type</SortLink>
                  </TableHead>
                  <TableHead>
                    <SortLink column="ville">Ville</SortLink>
                  </TableHead>
                  <TableHead>
                    <SortLink column="canton">Canton</SortLink>
                  </TableHead>
                  <TableHead className="text-right">
                    <SortLink column="score" className="justify-end w-full">Score</SortLink>
                  </TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>
                    <SortLink column="completude">Infos</SortLink>
                  </TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">
                    <SortLink column="date" className="justify-end w-full">Date</SortLink>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link
                        href={`/prospects/${p.id}`}
                        className="font-medium hover:underline"
                      >
                        {p.nomEntreprise}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={getTypeColor(p.type)}>
                        {PROSPECT_TYPES[p.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {p.ville ?? "\u2014"}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs font-mono">
                      {p.canton}
                    </TableCell>
                    <TableCell className="text-right">
                      <ScoreBadge
                        id={p.id}
                        score={p.scoreQualification ?? p.score}
                        scoreManual={p.scoreManual ?? false}
                        type="prospect"
                        size="sm"
                      />
                    </TableCell>
                    <TableCell>
                      {p.tierQualification ? (
                        <Badge
                          variant="outline"
                          className={`font-mono font-bold ${getTierColor(
                            p.tierQualification as "A" | "B" | "C",
                          )}`}
                        >
                          {p.tierQualification}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">{"—"}</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {completudeDots(p.completude)}
                        {infoIcons(p)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`${getPipelineColor(p.statutPipeline)} text-white border-0`}>
                        {PIPELINE_STATUSES[p.statutPipeline]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      {SOURCES[p.source as keyof typeof SOURCES] ?? p.source}
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground text-xs">
                      {new Date(p.creeLe).toLocaleDateString("fr-CH")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager total={sorted.length} pageSize={PAGE_SIZE} currentPage={currentPage} />
        </CardContent>
      </Card>
      </Suspense>
    </div>
  );
}
