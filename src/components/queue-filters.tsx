"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

const TYPES = ["architecte", "decorateur", "poseur", "designer", "agenceur", "carreleur", "autre"];
const CANTONS = ["VD", "GE", "VS", "FR", "NE", "JU", "BE", "ZH", "BS"];
const SOURCES = [
  { value: "google_maps", label: "Google Maps" },
  { value: "local_ch", label: "Local.ch" },
  { value: "sia", label: "SIA" },
  { value: "zefix", label: "Zefix" },
  { value: "manual", label: "Manuel" },
];

interface Props {
  statut: string;
}

export function QueueFilters({ statut }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(sp.toString());
      params.set("statut", statut);
      params.set("page", "1");
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, sp, statut]
  );

  const clear = useCallback(() => {
    router.push(`${pathname}?statut=${statut}`);
  }, [router, pathname, statut]);

  const q = sp.get("q") ?? "";
  const type = sp.get("type") ?? "";
  const canton = sp.get("canton") ?? "";
  const source = sp.get("source") ?? "";
  const hasFilters = !!(q || type || canton || source);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        placeholder="Rechercher..."
        value={q}
        onChange={(e) => update("q", e.target.value)}
        className="h-8 w-44 text-sm"
      />

      <select
        value={type}
        onChange={(e) => update("type", e.target.value)}
        className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
      >
        <option value="">Tous types</option>
        {TYPES.map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>

      <select
        value={canton}
        onChange={(e) => update("canton", e.target.value)}
        className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
      >
        <option value="">Tous cantons</option>
        {CANTONS.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>

      <select
        value={source}
        onChange={(e) => update("source", e.target.value)}
        className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
      >
        <option value="">Toutes sources</option>
        {SOURCES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>

      {hasFilters && (
        <Button variant="ghost" size="sm" onClick={clear} className="h-8 gap-1 text-muted-foreground">
          <X className="h-3.5 w-3.5" />
          Effacer
        </Button>
      )}
    </div>
  );
}
