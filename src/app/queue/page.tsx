export const dynamic = "force-dynamic";

import { getCandidats } from "@/lib/actions";
import { approveCandidat, rejectCandidat } from "@/lib/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { ScoreBadge } from "@/components/score-badge";
import { Inbox, CheckCircle, XCircle, Inbox as InboxEmpty } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { SOURCES } from "@/lib/constants";
import { SortLink } from "@/components/sort-link";
import { Pager } from "@/components/pager";

const PAGE_SIZE = 50;
type SortCol = "nom" | "type" | "ville" | "canton" | "source" | "date";
type SortOrder = "asc" | "desc";

const TABS = [
  { key: "en_attente", label: "En attente" },
  { key: "approuve", label: "Approuvés" },
  { key: "rejete", label: "Rejetés" },
] as const;

function sourceLabel(source: string): string {
  return SOURCES[source as keyof typeof SOURCES] ?? source;
}

export default async function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; sort?: string; order?: string; page?: string }>;
}) {
  const { statut: rawStatut, sort, order, page: pageParam } = await searchParams;
  const statut =
    rawStatut && ["en_attente", "approuve", "rejete"].includes(rawStatut)
      ? rawStatut
      : "en_attente";

  const sortCol = (sort as SortCol) ?? "date";
  const sortOrder: SortOrder = order === "asc" ? "asc" : "desc";
  const currentPage = Math.max(1, parseInt(pageParam ?? "1", 10));

  const [{ items, total }, pendingResult] = await Promise.all([
    getCandidats({ statut }),
    statut === "en_attente" ? Promise.resolve(null) : getCandidats({ statut: "en_attente" }),
  ]);
  const pendingCount = statut === "en_attente" ? total : pendingResult!.total;

  const sorted = [...items].sort((a, b) => {
    let cmp = 0;
    switch (sortCol) {
      case "nom":
        cmp = a.nomEntreprise.localeCompare(b.nomEntreprise, "fr");
        break;
      case "type":
        cmp = (a.type ?? "").localeCompare(b.type ?? "", "fr");
        break;
      case "ville":
        cmp = (a.ville ?? "").localeCompare(b.ville ?? "", "fr");
        break;
      case "canton":
        cmp = (a.canton ?? "").localeCompare(b.canton ?? "", "fr");
        break;
      case "source":
        cmp = a.source.localeCompare(b.source, "fr");
        break;
      case "date":
        cmp = new Date(a.scrapedAt).getTime() - new Date(b.scrapedAt).getTime();
        break;
    }
    return sortOrder === "asc" ? cmp : -cmp;
  });

  const paged = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Inbox className="h-6 w-6" />
        <h1 className="text-2xl font-semibold tracking-tight">File de modération</h1>
        {pendingCount > 0 && (
          <Badge className="bg-amber-500 text-white border-0 font-mono">
            {pendingCount}
          </Badge>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/queue?statut=${tab.key}`}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              statut === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      <Suspense>
        <Card>
          <CardContent className="p-0">
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <InboxEmpty className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground">
                  Aucun candidat dans cette file.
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
                      <SortLink column="canton">Canton</SortLink>
                    </TableHead>
                    <TableHead>
                      <SortLink column="ville">Ville</SortLink>
                    </TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Téléphone</TableHead>
                    <TableHead>
                      <SortLink column="source">Source</SortLink>
                    </TableHead>
                    <TableHead className="text-right">Score</TableHead>
                    <TableHead className="text-right">
                      <SortLink column="date" className="justify-end w-full">Date</SortLink>
                    </TableHead>
                    {statut === "en_attente" && (
                      <TableHead className="text-right">Actions</TableHead>
                    )}
                    {statut === "rejete" && (
                      <TableHead>Raison</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        <Link href={`/queue/${c.id}`} className="hover:underline">
                          {c.nomEntreprise}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {c.type ? (
                          <Badge variant="outline" className="text-xs">
                            {c.type}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">&mdash;</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs font-mono">
                        {c.canton ?? "\u2014"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {c.ville ?? "\u2014"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {c.email ?? "\u2014"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {c.telephone ?? "\u2014"}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {sourceLabel(c.source)}
                      </TableCell>
                      <TableCell className="text-right">
                        <ScoreBadge
                          id={c.id}
                          score={c.matchScore != null ? Math.round(c.matchScore) : null}
                          scoreManual={c.scoreManual ?? false}
                          type="candidat"
                          size="sm"
                        />
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground font-mono text-xs">
                        {new Date(c.scrapedAt).toLocaleDateString("fr-CH")}
                      </TableCell>
                      {statut === "en_attente" && (
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <form
                              action={async () => {
                                "use server";
                                await approveCandidat(c.id);
                              }}
                            >
                              <Button
                                type="submit"
                                size="sm"
                                className="h-7 px-2 bg-green-600 hover:bg-green-500 text-white border-0 text-xs"
                              >
                                <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                Approuver
                              </Button>
                            </form>
                            <form
                              action={async () => {
                                "use server";
                                await rejectCandidat(c.id);
                              }}
                            >
                              <Button
                                type="submit"
                                size="sm"
                                variant="destructive"
                                className="h-7 px-2 text-xs"
                              >
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                                Rejeter
                              </Button>
                            </form>
                          </div>
                        </TableCell>
                      )}
                      {statut === "rejete" && (
                        <TableCell className="text-muted-foreground text-xs">
                          {c.rejectedReason ?? "\u2014"}
                        </TableCell>
                      )}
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
