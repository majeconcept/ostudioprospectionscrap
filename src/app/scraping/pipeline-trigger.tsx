"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, Loader2, CheckCircle, XCircle, Clock } from "lucide-react";
import { triggerPipelineEngine } from "./scraping-actions";

const CANTONS = [
  { code: "VD", label: "Vaud", lang: "fr" },
  { code: "GE", label: "Genève", lang: "fr" },
  { code: "VS", label: "Valais", lang: "fr" },
  { code: "FR", label: "Fribourg", lang: "fr" },
  { code: "NE", label: "Neuchâtel", lang: "fr" },
  { code: "JU", label: "Jura", lang: "fr" },
  { code: "BE", label: "Berne", lang: "de" },
  { code: "ZH", label: "Zurich", lang: "de" },
  { code: "AG", label: "Argovie", lang: "de" },
  { code: "LU", label: "Lucerne", lang: "de" },
  { code: "SG", label: "Saint-Gall", lang: "de" },
  { code: "BS", label: "Bâle-Ville", lang: "de" },
  { code: "BL", label: "Bâle-Campagne", lang: "de" },
  { code: "SO", label: "Soleure", lang: "de" },
  { code: "TG", label: "Thurgovie", lang: "de" },
  { code: "GR", label: "Grisons", lang: "de" },
  { code: "TI", label: "Tessin", lang: "it" },
  { code: "ZG", label: "Zoug", lang: "de" },
  { code: "SZ", label: "Schwytz", lang: "de" },
  { code: "SH", label: "Schaffhouse", lang: "de" },
  { code: "AR", label: "Appenzell Rh.-Ext.", lang: "de" },
  { code: "AI", label: "Appenzell Rh.-Int.", lang: "de" },
  { code: "UR", label: "Uri", lang: "de" },
  { code: "OW", label: "Obwald", lang: "de" },
  { code: "NW", label: "Nidwald", lang: "de" },
  { code: "GL", label: "Glaris", lang: "de" },
];

const VILLES_PAR_CANTON: Record<string, string> = {
  VD: "Lausanne", GE: "Genève", VS: "Sion", FR: "Fribourg",
  NE: "Neuchâtel", JU: "Delémont", BE: "Bern", ZH: "Zürich",
  AG: "Aarau", LU: "Luzern", SG: "St. Gallen", BS: "Basel",
  BL: "Liestal", SO: "Solothurn", TG: "Frauenfeld", GR: "Chur",
  TI: "Lugano", ZG: "Zug", SZ: "Schwyz", SH: "Schaffhausen",
  AR: "Herisau", AI: "Appenzell", UR: "Altdorf", OW: "Sarnen",
  NW: "Stans", GL: "Glarus",
};

const SOURCES = [
  { value: "google_maps", label: "Google Maps" },
  { value: "local_ch",    label: "local.ch" },
  { value: "zefix",       label: "Zefix (registre commerce)" },
];

type JobStatus = {
  id: string;
  status: "pending" | "running" | "done" | "error";
  total: number;
  done: number;
  errors: number;
};

export function PipelineTrigger() {
  const router = useRouter();
  const [query, setQuery] = useState("architecte");
  const [canton, setCanton] = useState("VD");
  const [lang, setLang] = useState<"fr" | "de" | "it">("fr");
  const [limit, setLimit] = useState("20");
  const [source, setSource] = useState("google_maps");
  const [loading, setLoading] = useState(false);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ville = VILLES_PAR_CANTON[canton] ?? canton;

  function onCantonChange(val: string) {
    setCanton(val);
    const found = CANTONS.find((c) => c.code === val);
    if (found) setLang(found.lang as "fr" | "de" | "it");
  }

  async function handleLaunch() {
    setLoading(true);
    setError(null);
    setJob(null);
    const res = await triggerPipelineEngine({ query, ville, canton, lang, limit: parseInt(limit) || 20, source });
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Erreur inconnue");
    } else {
      setJob({ id: res.jobId!, status: "running", total: 0, done: 0, errors: 0 });
      router.refresh();
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">Pipeline Google Maps</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {/* Source */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Source</Label>
            <Select value={source} onValueChange={(v) => v && setSource(v)}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SOURCES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Canton */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Canton</Label>
            <Select value={canton} onValueChange={(v) => v && onCantonChange(v)}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CANTONS.map((c) => (
                  <SelectItem key={c.code} value={c.code}>
                    {c.code} — {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Langue */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Langue de recherche</Label>
            <Select value={lang} onValueChange={(v) => v && setLang(v as "fr" | "de" | "it")}>
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="de">Deutsch</SelectItem>
                <SelectItem value="it">Italiano</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Limite */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Limite</Label>
            <Input
              className="h-8 text-sm"
              type="number"
              min={1}
              max={100}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </div>
        </div>

        {/* Query */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            Recherche — <span className="text-muted-foreground/60">ville cible : {ville}</span>
          </Label>
          <Input
            className="h-8 text-sm"
            placeholder='ex: "architecte" ou "Innenarchitekt"'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <Button
          size="sm"
          className="w-full"
          onClick={handleLaunch}
          disabled={loading || !query.trim()}
        >
          {loading ? (
            <><Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" />Lancement...</>
          ) : (
            <><Play className="h-3.5 w-3.5 mr-2" />Lancer le pipeline</>
          )}
        </Button>

        {error && (
          <p className="text-xs text-destructive flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5 shrink-0" />{error}
          </p>
        )}

        {job && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {job.status === "running" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
            ) : job.status === "done" ? (
              <CheckCircle className="h-3.5 w-3.5 text-green-400" />
            ) : (
              <Clock className="h-3.5 w-3.5" />
            )}
            Job <code className="font-mono">{job.id.slice(0, 8)}</code> en cours —
            résultats dans la <a href="/queue" className="text-primary hover:underline">file de modération</a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
