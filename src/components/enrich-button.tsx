"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, CheckCircle } from "lucide-react";
import { enrichProspect } from "@/lib/actions";

interface Props {
  prospectId: string;
}

export function EnrichButton({ prospectId }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [fields, setFields] = useState<string[]>([]);

  async function run() {
    setStatus("loading");
    try {
      const result = await enrichProspect(prospectId);
      setFields(result.fields);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-green-400 text-sm">
          <CheckCircle className="h-4 w-4" />
          {fields.length > 0
            ? `${fields.length} champ${fields.length > 1 ? "s" : ""} enrichi${fields.length > 1 ? "s" : ""}`
            : "Aucune donnée supplémentaire trouvée"}
        </div>
        {fields.length > 0 && (
          <p className="text-xs text-muted-foreground font-mono">
            {fields.join(", ")}
          </p>
        )}
        <Button
          size="sm"
          variant="outline"
          className="w-full text-xs"
          onClick={() => { setStatus("idle"); setFields([]); }}
        >
          Relancer
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={run}
      disabled={status === "loading"}
      size="sm"
      variant="outline"
      className="w-full gap-2"
    >
      {status === "loading" ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Enrichissement…
        </>
      ) : (
        <>
          <Sparkles className="h-4 w-4" />
          Enrichir la fiche
        </>
      )}
      {status === "error" && (
        <span className="text-red-400 text-xs ml-1">Erreur</span>
      )}
    </Button>
  );
}
