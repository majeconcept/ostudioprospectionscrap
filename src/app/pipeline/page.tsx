export const dynamic = "force-dynamic";

import { getProspectsByStatus } from "@/lib/actions";
import {
  PIPELINE_STATUSES,
  PIPELINE_STATUS_ORDER,
  PROSPECT_TYPES,
  getPipelineColor,
  getTypeColor,
} from "@/lib/constants";
import { getScoreColor } from "@/lib/scoring";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { KanbanSquare, MapPin } from "lucide-react";

export default async function PipelinePage() {
  const grouped = await getProspectsByStatus();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <KanbanSquare className="h-6 w-6" />
          Pipeline
        </h1>
        <p className="text-sm text-muted-foreground">
          Vue kanban de votre prospection
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {PIPELINE_STATUS_ORDER.map((status) => {
          const prospects = grouped[status] ?? [];
          return (
            <div key={status} className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`h-2.5 w-2.5 rounded-full ${getPipelineColor(status)}`}
                  />
                  <h2 className="text-sm font-medium">
                    {PIPELINE_STATUSES[status as keyof typeof PIPELINE_STATUSES]}
                  </h2>
                </div>
                <Badge variant="secondary" className="font-mono text-xs">
                  {prospects.length}
                </Badge>
              </div>

              <div className="space-y-2">
                {prospects.length === 0 ? (
                  <div className="border border-dashed border-border rounded-md p-4 text-center">
                    <p className="text-xs text-muted-foreground">Aucun</p>
                  </div>
                ) : (
                  prospects.map((p) => (
                    <Link key={p.id} href={`/prospects/${p.id}`}>
                      <Card className="hover:border-foreground/20 transition-colors cursor-pointer">
                        <CardContent className="p-3 space-y-2">
                          <p className="text-sm font-medium leading-tight">
                            {p.nomEntreprise}
                          </p>
                          <div className="flex items-center justify-between">
                            <Badge
                              variant="outline"
                              className={`text-xs ${getTypeColor(p.type)}`}
                            >
                              {PROSPECT_TYPES[p.type]}
                            </Badge>
                            <span
                              className={`text-xs font-mono font-bold ${getScoreColor(p.score)}`}
                            >
                              {p.score}
                            </span>
                          </div>
                          {p.ville && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {p.ville}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    </Link>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
