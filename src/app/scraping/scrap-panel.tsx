"use client";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MapPin, Server, FileText } from "lucide-react";
import { PlacesSearchTrigger } from "./places-search-trigger";
import { PipelineTrigger } from "./pipeline-trigger";
import { ScrapingTrigger } from "./scraping-trigger";

/**
 * Panneau de scraping unifié — 3 sources dans un seul endroit.
 *
 *  - Google Places : recherche ciblée métier + ville + rayon (le plus rapide
 *    pour sortir une liste ciblée). Crée des prospects scorés directement.
 *  - Pipeline Engine : scraping multi-source VPS (local.ch / maps) par canton.
 *  - Zefix : balayage large du registre du commerce (termes prédéfinis, VD).
 *
 * Tous les chemins produisent des prospects scorés v2 (tier A/B/C).
 */
export function ScrapPanel({ isRunning }: { isRunning: boolean }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Nouveau scrap</CardTitle>
        <p className="text-xs text-muted-foreground">
          Choisis une source. Tous les résultats sont scorés automatiquement
          (tier A/B/C) et apparaissent dans Prospects ou la File selon la source.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="places" className="w-full">
          <TabsList>
            <TabsTrigger value="places" className="gap-2">
              <MapPin className="h-4 w-4" />
              Google Places
            </TabsTrigger>
            <TabsTrigger value="pipeline" className="gap-2">
              <Server className="h-4 w-4" />
              Pipeline VPS
            </TabsTrigger>
            <TabsTrigger value="zefix" className="gap-2">
              <FileText className="h-4 w-4" />
              Zefix
            </TabsTrigger>
          </TabsList>

          <TabsContent value="places" className="pt-4">
            <p className="text-xs text-muted-foreground mb-3">
              Recherche ciblée : métier + ville + rayon. Idéal pour sortir
              vite une liste précise (ex: « architecte d'intérieur », Lausanne,
              10 km). Crée des prospects scorés directement.
            </p>
            <PlacesSearchTrigger />
          </TabsContent>

          <TabsContent value="pipeline" className="pt-4">
            <p className="text-xs text-muted-foreground mb-3">
              Scraping multi-source (local.ch / Google Maps) via le VPS, par
              canton. Volume plus large, passe par la File de modération.
            </p>
            <PipelineTrigger />
          </TabsContent>

          <TabsContent value="zefix" className="pt-4">
            <p className="text-xs text-muted-foreground mb-3">
              Balayage large du registre du commerce (termes métier prédéfinis,
              canton de Vaud). Crée des prospects scorés directement. Lance et
              laisse tourner.
            </p>
            <ScrapingTrigger isRunning={isRunning} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
