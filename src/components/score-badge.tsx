"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Check, Pencil, X } from "lucide-react";
import { updateScore } from "@/lib/actions";
import { cn } from "@/lib/utils";

interface ScoreBadgeProps {
  id: string;
  score: number | null | undefined;
  scoreManual?: boolean;
  type: "prospect" | "candidat";
  size?: "sm" | "md";
}

export function scoreSeuil(score: number): "chaud" | "suivre" | "froid" {
  if (score >= 70) return "chaud";
  if (score >= 45) return "suivre";
  return "froid";
}

export function ScoreBadge({ id, score, scoreManual, type, size = "md" }: ScoreBadgeProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(score ?? ""));
  const [current, setCurrent] = useState(score);
  const [isManual, setIsManual] = useState(scoreManual ?? false);
  const [isPending, startTransition] = useTransition();

  if (current == null) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Définir un score"
      >
        — définir
      </button>
    );
  }

  const seuil = scoreSeuil(current);
  const colorClass =
    seuil === "chaud"  ? "bg-green-500/20 text-green-400 border-green-500/30" :
    seuil === "suivre" ? "bg-amber-500/20 text-amber-400 border-amber-500/30" :
                         "bg-zinc-500/20 text-zinc-400 border-zinc-500/30";

  function handleSave() {
    const n = parseInt(value);
    if (isNaN(n) || n < 0 || n > 100) return;
    startTransition(async () => {
      await updateScore(id, n, type);
      setCurrent(n);
      setIsManual(true);
      setEditing(false);
    });
  }

  function handleCancel() {
    setValue(String(current));
    setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <Input
          className="h-6 w-14 text-xs px-1.5 font-mono"
          type="number"
          min={0}
          max={100}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSave();
            if (e.key === "Escape") handleCancel();
          }}
          autoFocus
        />
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={handleSave}
          disabled={isPending}
        >
          <Check className="h-3 w-3 text-green-400" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={handleCancel}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    );
  }

  return (
    <button
      onClick={() => { setValue(String(current)); setEditing(true); }}
      title="Cliquer pour modifier le score"
      className="group flex items-center gap-1"
    >
      <Badge
        variant="outline"
        className={cn(
          colorClass,
          size === "sm" ? "text-xs px-1.5 h-5" : "text-xs px-2 h-6",
          "font-mono cursor-pointer group-hover:opacity-80 transition-opacity"
        )}
      >
        {current}
      </Badge>
      {isManual && (
        <Pencil className="h-2.5 w-2.5 text-muted-foreground/50 group-hover:text-muted-foreground transition-colors" />
      )}
    </button>
  );
}

export function ScoreSeuilBadge({ score }: { score: number | null | undefined }) {
  if (score == null) return null;
  const seuil = scoreSeuil(score);
  const label = seuil === "chaud" ? "Chaud" : seuil === "suivre" ? "À suivre" : "Froid";
  const cls =
    seuil === "chaud"  ? "bg-green-500/10 text-green-400 border-green-500/20" :
    seuil === "suivre" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                         "bg-zinc-500/10 text-zinc-400 border-zinc-500/20";
  return (
    <Badge variant="outline" className={cn("text-xs", cls)}>{label}</Badge>
  );
}
