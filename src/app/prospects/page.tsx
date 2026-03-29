export const dynamic = "force-dynamic";

import { getProspects } from "@/lib/actions";
import {
  PROSPECT_TYPES,
  PIPELINE_STATUSES,
  SOURCES,
  getTypeColor,
  getPipelineColor,
} from "@/lib/constants";
import { getScoreColor } from "@/lib/scoring";
import { ProspectFilters } from "@/components/prospect-filters";
import {
  Card,
  CardHeader,
  CardTitle,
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
import { Plus, Users } from "lucide-react";
import Link from "next/link";

export default async function ProspectsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; statut?: string; q?: string }>;
}) {
  const { type, statut, q } = await searchParams;

  const prospects = await getProspects({
    type,
    statutPipeline: statut,
    q,
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Prospects</h1>
          <Badge variant="secondary" className="font-mono">
            {prospects.length}
          </Badge>
        </div>
        <Link
          href="/prospects/new"
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium transition-colors hover:bg-primary/80"
        >
          <Plus className="h-4 w-4" />
          Ajouter
        </Link>
      </div>

      <ProspectFilters
        currentType={type}
        currentStatut={statut}
        currentSearch={q}
      />

      <Card>
        <CardContent className="p-0">
          {prospects.length === 0 ? (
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
                  <TableHead>Entreprise</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Ville</TableHead>
                  <TableHead className="text-right">Score</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {prospects.map((p) => (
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
                      <Badge
                        variant="outline"
                        className={getTypeColor(p.type)}
                      >
                        {PROSPECT_TYPES[p.type]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {p.ville ?? "\u2014"}
                    </TableCell>
                    <TableCell
                      className={`text-right font-mono ${getScoreColor(p.score)}`}
                    >
                      {p.score}
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={`${getPipelineColor(p.statutPipeline)} text-white border-0`}
                      >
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
        </CardContent>
      </Card>
    </div>
  );
}
