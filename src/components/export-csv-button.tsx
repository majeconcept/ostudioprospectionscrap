"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  type?: string;
  statut?: string;
  q?: string;
  tier?: string;
}

export function ExportCsvButton({ type, statut, q, tier }: Props) {
  function handleExport() {
    const params = new URLSearchParams();
    if (type && type !== "all") params.set("type", type);
    if (statut && statut !== "all") params.set("statut", statut);
    if (tier && tier !== "all") params.set("tier", tier);
    if (q) params.set("q", q);
    window.location.href = `/api/prospects/export?${params.toString()}`;
  }

  return (
    <Button onClick={handleExport} variant="outline" size="sm" className="gap-2">
      <Download className="h-4 w-4" />
      Export CSV
    </Button>
  );
}
