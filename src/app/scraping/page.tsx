export const dynamic = "force-dynamic";

import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Bot, Activity, Search, Clock } from "lucide-react";
import { ScrapingTrigger } from "./scraping-trigger";
import { PipelineTrigger } from "./pipeline-trigger";
import { PlacesSearchTrigger } from "./places-search-trigger";

function statutBadge(statut: string) {
  const map: Record<string, string> = {
    en_cours: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    termine: "bg-green-500/20 text-green-400 border-green-500/30",
    erreur: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  const labels: Record<string, string> = {
    en_cours: "En cours",
    termine: "Terminé",
    erreur: "Erreur",
  };
  return (
    <Badge variant="outline" className={map[statut] ?? "bg-zinc-500/20 text-zinc-400"}>
      {labels[statut] ?? statut}
    </Badge>
  );
}

function formatDuration(start: Date, end: Date | null): string {
  if (!end) return "En cours…";
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
}

export default async function ScrapingPage() {
  const runs = await prisma.scrapeRun.findMany({
    orderBy: { debutLe: "desc" },
    take: 20,
  });

  const totalRuns = await prisma.scrapeRun.count();
  const totals = await prisma.scrapeRun.aggregate({
    _sum: { nbTrouves: true, nbNouveau: true },
  });
  const lastRun = runs[0] ?? null;
  const hasRunning = runs.some((r) => r.statut === "en_cours");

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bot className="h-6 w-6" />
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Scraping</h1>
        </div>
        <ScrapingTrigger isRunning={hasRunning} />
      </div>

      {/* Pipeline Engine (VPS Hetzner) */}
      <PipelineTrigger />

      {/* Recherche Google Places (direct depuis Next.js) */}
      <PlacesSearchTrigger />

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Total runs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono">{totalRuns}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Search className="h-4 w-4" />
              Prospects trouvés
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono">
              {totals._sum.nbTrouves ?? 0}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {totals._sum.nbNouveau ?? 0} nouveaux
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Dernier run
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lastRun ? (
              <>
                <p className="text-sm font-medium">
                  {lastRun.source}
                  {lastRun.canton ? ` — ${lastRun.canton}` : ""}
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  {new Date(lastRun.debutLe).toLocaleString("fr-CH")}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Aucun run</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Runs table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historique des runs</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {runs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Bot className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Aucun run enregistré.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Lancez votre premier scraping avec le bouton ci-dessus.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Source</TableHead>
                  <TableHead>Canton</TableHead>
                  <TableHead>Démarré</TableHead>
                  <TableHead>Durée</TableHead>
                  <TableHead className="text-right">Trouvés</TableHead>
                  <TableHead className="text-right">Nouveaux</TableHead>
                  <TableHead className="text-right">Doublons</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="font-medium">{run.source}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {run.canton ?? "\u2014"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {new Date(run.debutLe).toLocaleString("fr-CH")}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatDuration(run.debutLe, run.finLe)}
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {run.nbTrouves}
                    </TableCell>
                    <TableCell className="text-right font-mono text-green-400">
                      {run.nbNouveau}
                    </TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground">
                      {run.nbDoublons}
                    </TableCell>
                    <TableCell>{statutBadge(run.statut)}</TableCell>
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
