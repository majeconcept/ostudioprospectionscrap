export const dynamic = "force-dynamic";

import { getDashboardStats } from "@/lib/actions";
import {
  PROSPECT_TYPES,
  PIPELINE_STATUSES,
  getTypeColor,
  getPipelineColor,
} from "@/lib/constants";
import { getScoreColor } from "@/lib/scoring";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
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
import { Users, TrendingUp, GitBranch, UserCheck } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  const statCards = [
    {
      label: "Total Prospects",
      value: stats.total,
      icon: Users,
      description: "Tous types confondus",
    },
    {
      label: "Score Moyen",
      value: stats.averageScore,
      icon: TrendingUp,
      description: "Sur 100",
    },
    {
      label: "En Pipeline",
      value: stats.enPipeline,
      icon: GitBranch,
      description: "En cours de traitement",
    },
    {
      label: "Actifs",
      value: stats.actifs,
      icon: UserCheck,
      description: "Clients actifs",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Vue d&apos;ensemble de votre prospection
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {s.label}
              </CardTitle>
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-mono">{s.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {s.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Derniers prospects</CardTitle>
            <CardDescription>Les 5 derniers ajouts</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentProspects.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Aucun prospect pour le moment.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nom</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Ville</TableHead>
                    <TableHead className="text-right">Score</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentProspects.map((p) => (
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

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Derniers projets d&eacute;tect&eacute;s
            </CardTitle>
            <CardDescription>
              Projets identifi&eacute;s par la veille
            </CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recentProjets.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Aucun projet d&eacute;tect&eacute; pour le moment.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Titre</TableHead>
                    <TableHead>Prospect</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead className="text-right">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.recentProjets.map((pj) => (
                    <TableRow key={pj.id}>
                      <TableCell className="font-medium">
                        {pj.titre}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {pj.prospect?.nomEntreprise ?? "\u2014"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {pj.source}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground text-xs">
                        {new Date(pj.dateDetection).toLocaleDateString("fr-CH")}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
