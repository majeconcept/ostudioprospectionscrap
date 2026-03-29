"use client";

import dynamic from "next/dynamic";

type ProspectPin = {
  id: string;
  nomEntreprise: string;
  type: "architecte" | "decorateur" | "poseur";
  ville: string | null;
  score: number;
  statutPipeline: string;
};

const MapClient = dynamic(() => import("@/components/map-client"), {
  ssr: false,
  loading: () => (
    <div
      className="rounded-xl border border-border bg-muted/20 flex items-center justify-center"
      style={{ height: 540 }}
    >
      <p className="text-sm text-muted-foreground">Chargement de la carte…</p>
    </div>
  ),
});

export default function MapWrapper({ prospects }: { prospects: ProspectPin[] }) {
  return <MapClient prospects={prospects} />;
}
