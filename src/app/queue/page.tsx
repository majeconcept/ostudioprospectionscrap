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
import { Inbox, CheckCircle, XCircle, Inbox as InboxEmpty } from "lucide-react";
import Link from "next/link";
import { SOURCES } from "@/lib/constants";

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
  searchParams: Promise<{ statut?: string }>;
}) {
  const { statut: rawStatut } = await searchParams;
  const statut =
    rawStatut && ["en_attente", "approuve", "rejete"].includes(rawStatut)
      ? rawStatut
      : "en_attente";

  const { items, total } = await getCandidats({ statut });
  const pendingCount = statut === "en_attente" ? total : (await getCandidats({ statut: "en_attente" })).total;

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

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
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
                  <TableHead>Entreprise</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Canton / Ville</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Téléphone</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Date</TableHead>
                  {statut === "en_attente" && (
                    <TableHead className="text-right">Actions</TableHead>
                  )}
                  {statut === "rejete" && (
                    <TableHead>Raison</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.nomEntreprise}</TableCell>
                    <TableCell>
                      {c.type ? (
                        <Badge variant="outline" className="text-xs">
                          {c.type}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-xs">&mdash;</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {[c.canton, c.ville].filter(Boolean).join(" / ") || "\u2014"}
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
                    <TableCell className="text-muted-foreground font-mono text-xs">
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
        </CardContent>
      </Card>
    </div>
  );
}
