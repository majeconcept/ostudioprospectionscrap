export const dynamic = "force-dynamic";

import { getSignals, getSignalsCount } from "@/lib/actions";
import { markSignalRead } from "@/lib/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Rss,
  Building2,
  MapPin,
  Users,
  Briefcase,
  Eye,
  BellOff,
} from "lucide-react";
import Link from "next/link";

const SIGNAL_TYPES = [
  { key: "permis_construire", label: "Permis construire", icon: Building2, color: "text-blue-400" },
  { key: "nouveau_bureau", label: "Nouveau bureau", icon: MapPin, color: "text-purple-400" },
  { key: "recrutement", label: "Recrutement", icon: Users, color: "text-amber-400" },
  { key: "nouveau_projet", label: "Nouveau projet", icon: Briefcase, color: "text-green-400" },
] as const;

type SignalTypeKey = (typeof SIGNAL_TYPES)[number]["key"];

function SignalIcon({ type }: { type: string }) {
  const found = SIGNAL_TYPES.find((t) => t.key === type);
  if (!found) return <Rss className="h-5 w-5 text-muted-foreground" />;
  const Icon = found.icon;
  return <Icon className={`h-5 w-5 ${found.color}`} />;
}

function signalTypeLabel(type: string): string {
  return SIGNAL_TYPES.find((t) => t.key === type)?.label ?? type;
}

const FILTER_TABS = [
  { key: "tous", label: "Tous" },
  { key: "non_lus", label: "Non lus" },
  ...SIGNAL_TYPES.map((t) => ({ key: t.key, label: t.label })),
] as const;

export default async function VeillePage({
  searchParams,
}: {
  searchParams: Promise<{ filtre?: string }>;
}) {
  const { filtre: rawFiltre } = await searchParams;
  const filtre = rawFiltre ?? "tous";

  const unreadCount = await getSignalsCount();

  let luFilter: boolean | undefined;
  let typeFilter: string | undefined;

  if (filtre === "non_lus") {
    luFilter = false;
  } else if (filtre !== "tous") {
    typeFilter = filtre;
  }

  const allSignals = await getSignals(luFilter);
  const signals = typeFilter
    ? allSignals.filter((s) => s.type === typeFilter)
    : allSignals;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Rss className="h-6 w-6" />
        <h1 className="text-2xl font-semibold tracking-tight">Veille &amp; Signaux</h1>
        {unreadCount > 0 && (
          <Badge className="bg-amber-500 text-white border-0 font-mono">
            {unreadCount} non {unreadCount === 1 ? "lu" : "lus"}
          </Badge>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1 border-b border-border">
        {FILTER_TABS.map((tab) => (
          <Link
            key={tab.key}
            href={`/veille?filtre=${tab.key}`}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              filtre === tab.key
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Signals list */}
      {signals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <BellOff className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Aucun signal pour ce filtre.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {signals.map((signal) => (
            <Card
              key={signal.id}
              className={signal.lu ? "opacity-60" : ""}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 shrink-0">
                    <SignalIcon type={signal.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-sm leading-snug">{signal.titre}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-xs px-1.5 py-0">
                            {signalTypeLabel(signal.type)}
                          </Badge>
                          {signal.prospect && (
                            <Link
                              href={`/prospects/${signal.prospect.id}`}
                              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                            >
                              {signal.prospect.nomEntreprise}
                            </Link>
                          )}
                          {!signal.lu && (
                            <span className="inline-block h-2 w-2 rounded-full bg-amber-400" />
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-muted-foreground">
                          {new Date(signal.detecteLe).toLocaleDateString("fr-CH")}
                        </span>
                        {!signal.lu && (
                          <form
                            action={async () => {
                              "use server";
                              await markSignalRead(signal.id);
                            }}
                          >
                            <Button
                              type="submit"
                              size="sm"
                              variant="outline"
                              className="h-7 px-2 text-xs"
                            >
                              <Eye className="h-3.5 w-3.5 mr-1" />
                              Marquer lu
                            </Button>
                          </form>
                        )}
                        {signal.sourceUrl && (
                          <a
                            href={signal.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                          >
                            Source
                          </a>
                        )}
                      </div>
                    </div>
                    {signal.description && (
                      <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                        {signal.description}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
