"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MapPin, Loader2, Search, Plus, CheckCircle, XCircle } from "lucide-react";

interface PlaceResult {
  placeId: string;
  name: string;
  formattedAddress: string | null;
  location: { latitude: number; longitude: number } | null;
  rating: number | null;
  userRatingCount: number | null;
  websiteUri: string | null;
  phone: string | null;
}

interface SearchResponse {
  ok: boolean;
  results?: PlaceResult[];
  centerUsed?: { lat: number; lng: number; source: string };
  error?: string;
}

interface CreateResponse {
  ok: boolean;
  created?: number;
  duplicates?: number;
  errors?: number;
  prospectIds?: string[];
  error?: string;
}

const PROSPECT_TYPES = [
  { value: "architecte", label: "Architecte" },
  { value: "decorateur", label: "Décorateur" },
  { value: "designer", label: "Designer" },
  { value: "agenceur", label: "Agenceur" },
  { value: "carreleur", label: "Carreleur" },
  { value: "poseur", label: "Poseur" },
  { value: "pme_tertiaire", label: "PME tertiaire (SEDUS)" },
];

const CANTONS_SR = [
  { value: "VD", label: "Vaud" },
  { value: "GE", label: "Genève" },
  { value: "FR", label: "Fribourg" },
  { value: "NE", label: "Neuchâtel" },
  { value: "VS", label: "Valais (romand)" },
  { value: "JU", label: "Jura" },
  { value: "BE", label: "Berne (FR)" },
];

export function PlacesSearchTrigger() {
  const router = useRouter();

  const [query, setQuery] = useState("architecte d'intérieur");
  const [ville, setVille] = useState("Lausanne");
  const [canton, setCanton] = useState("VD");
  const [radiusKm, setRadiusKm] = useState("10");
  const [langue, setLangue] = useState<"fr" | "de" | "it">("fr");
  const [type, setType] = useState("architecte");
  const [fetchDetails, setFetchDetails] = useState(true);

  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchError, setSearchError] = useState<string | null>(null);
  const [centerUsed, setCenterUsed] = useState<{ source: string } | null>(null);

  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<CreateResponse | null>(null);

  async function handleSearch() {
    setSearching(true);
    setSearchError(null);
    setResults([]);
    setSelected(new Set());
    setImportResult(null);

    try {
      const res = await fetch("/api/places/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          ville: ville || undefined,
          canton,
          radiusKm: parseInt(radiusKm, 10),
          langue,
          maxResults: 20,
          fetchDetails,
        }),
      });
      const data = (await res.json()) as SearchResponse;
      if (!data.ok || data.error) {
        throw new Error(data.error ?? "Erreur inconnue");
      }
      setResults(data.results ?? []);
      setCenterUsed(data.centerUsed ?? null);
      // Sélection par défaut : tout ce qui a un nom
      setSelected(new Set((data.results ?? []).map((r) => r.placeId)));
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  }

  async function handleImport() {
    if (selected.size === 0) return;
    setImporting(true);
    setImportResult(null);

    try {
      const res = await fetch("/api/places/create-prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placeIds: Array.from(selected),
          type,
          canton,
          langue,
        }),
      });
      const data = (await res.json()) as CreateResponse;
      if (!data.ok || data.error) {
        throw new Error(data.error ?? "Erreur inconnue");
      }
      setImportResult(data);
      setTimeout(() => router.refresh(), 1000);
    } catch (err) {
      setImportResult({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setImporting(false);
    }
  }

  function toggleSelect(placeId: string) {
    const next = new Set(selected);
    if (next.has(placeId)) next.delete(placeId);
    else next.add(placeId);
    setSelected(next);
  }

  function selectAll() {
    setSelected(new Set(results.map((r) => r.placeId)));
  }
  function selectNone() {
    setSelected(new Set());
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MapPin className="h-4 w-4" />
          Recherche Google Places (ville + rayon)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Formulaire de recherche */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="lg:col-span-2 space-y-1">
            <Label htmlFor="ps-query" className="text-xs">Terme</Label>
            <Input
              id="ps-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="architecte d'intérieur, étude d'avocats…"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ps-ville" className="text-xs">Ville</Label>
            <Input
              id="ps-ville"
              value={ville}
              onChange={(e) => setVille(e.target.value)}
              placeholder="Lausanne"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="ps-radius" className="text-xs">Rayon (km)</Label>
            <Input
              id="ps-radius"
              type="number"
              min="1"
              max="50"
              value={radiusKm}
              onChange={(e) => setRadiusKm(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Canton (fallback)</Label>
            <Select value={canton} onValueChange={(v) => v && setCanton(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {CANTONS_SR.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Langue</Label>
            <Select value={langue} onValueChange={(v) => v && setLangue(v as "fr" | "de" | "it")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="de">Allemand</SelectItem>
                <SelectItem value="it">Italien</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Type prospect (à l'import)</Label>
            <Select value={type} onValueChange={(v) => v && setType(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PROSPECT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 text-xs text-muted-foreground select-none">
              <input
                type="checkbox"
                checked={fetchDetails}
                onChange={(e) => setFetchDetails(e.target.checked)}
                className="rounded"
              />
              Rating + reviews (coûte +17$/1k)
            </label>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleSearch} disabled={searching || !query} size="sm" className="gap-2">
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {searching ? "Recherche…" : "Rechercher"}
          </Button>
          {searchError && <p className="text-xs text-red-400">{searchError}</p>}
          {centerUsed && results.length > 0 && (
            <p className="text-xs text-muted-foreground">
              Centre : <Badge variant="outline">{centerUsed.source}</Badge> — {results.length} résultats
            </p>
          )}
        </div>

        {/* Résultats */}
        {results.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {selected.size} / {results.length} sélectionnés
              </p>
              <div className="flex gap-2">
                <Button onClick={selectAll} size="sm" variant="outline">Tout</Button>
                <Button onClick={selectNone} size="sm" variant="outline">Aucun</Button>
              </div>
            </div>
            <div className="border rounded-md divide-y">
              {results.map((r) => (
                <label
                  key={r.placeId}
                  className="flex items-start gap-3 p-3 hover:bg-muted/30 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(r.placeId)}
                    onChange={() => toggleSelect(r.placeId)}
                    className="mt-1"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{r.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.formattedAddress ?? "—"}
                    </p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      {r.rating != null && (
                        <span>★ {r.rating} ({r.userRatingCount ?? 0})</span>
                      )}
                      {r.phone && <span>{r.phone}</span>}
                      {r.websiteUri && <span className="truncate max-w-[200px]">{r.websiteUri}</span>}
                    </div>
                  </div>
                </label>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button
                onClick={handleImport}
                disabled={importing || selected.size === 0}
                size="sm"
                className="gap-2"
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {importing ? "Import…" : `Importer ${selected.size} prospect${selected.size > 1 ? "s" : ""}`}
              </Button>
              {importResult && (
                <div className="text-xs">
                  {importResult.ok && importResult.created != null ? (
                    <span className="flex items-center gap-1 text-green-400">
                      <CheckCircle className="h-3 w-3" />
                      {importResult.created} créés, {importResult.duplicates ?? 0} doublons, {importResult.errors ?? 0} erreurs
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-red-400">
                      <XCircle className="h-3 w-3" />
                      {importResult.error}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
