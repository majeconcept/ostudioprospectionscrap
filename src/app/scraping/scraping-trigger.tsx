"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bot, Loader2, RefreshCw, StopCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { triggerZefixScraper, stopScrapeRuns } from "./scraping-actions";

interface Props {
  isRunning: boolean;
}

export function ScrapingTrigger({ isRunning }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function launch() {
    setLoading(true);
    setError(null);
    try {
      const result = await triggerZefixScraper();
      if (!result.ok) throw new Error(result.error);
      setTimeout(() => router.refresh(), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {error && <p className="text-xs text-red-400">{error}</p>}
      <Button
        onClick={launch}
        disabled={loading || isRunning}
        size="sm"
        className="gap-2"
      >
        {loading || isRunning ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {isRunning ? "En cours…" : "Démarrage…"}
          </>
        ) : (
          <>
            <Bot className="h-4 w-4" />
            Lancer Zefix
          </>
        )}
      </Button>
      {isRunning && (
        <Button
          onClick={async () => { await stopScrapeRuns(); router.refresh(); }}
          variant="destructive"
          size="sm"
          className="gap-2"
        >
          <StopCircle className="h-4 w-4" />
          Forcer l&apos;arrêt
        </Button>
      )}
      <Button onClick={() => router.refresh()} variant="outline" size="sm" title="Rafraîchir">
        <RefreshCw className="h-4 w-4" />
      </Button>
    </div>
  );
}
