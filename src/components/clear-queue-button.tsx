"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { clearQueue } from "@/lib/actions";

interface Props {
  statut: string;
  count: number;
}

export function ClearQueueButton({ statut, count }: Props) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  if (count === 0) return null;

  async function handleClear() {
    if (!confirm(`Supprimer les ${count} entrées ? Cette action est irréversible.`)) return;
    setLoading(true);
    await clearQueue(statut);
    router.refresh();
    setLoading(false);
  }

  return (
    <Button
      onClick={handleClear}
      disabled={loading}
      variant="destructive"
      size="sm"
      className="h-8 gap-1.5 text-xs"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {loading ? "Suppression…" : `Vider (${count})`}
    </Button>
  );
}
