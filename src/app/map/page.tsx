import { Map } from "lucide-react";
import { prisma } from "@/lib/db";
import MapWrapper from "@/components/map-wrapper";

export default async function MapPage() {
  const prospects = await prisma.prospect.findMany({
    select: {
      id: true,
      nomEntreprise: true,
      type: true,
      ville: true,
      score: true,
      statutPipeline: true,
    },
    orderBy: { score: "desc" },
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Map className="h-6 w-6" />
          Carte
        </h1>
        <p className="text-sm text-muted-foreground">
          {prospects.length} prospect{prospects.length > 1 ? "s" : ""} — Canton de Vaud
        </p>
      </div>

      <MapWrapper prospects={prospects as any} />
    </div>
  );
}
