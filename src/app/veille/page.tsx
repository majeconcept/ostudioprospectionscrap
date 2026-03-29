import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Rss } from "lucide-react";

export default function VeillePage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Rss className="h-6 w-6" />
          Veille
        </h1>
        <p className="text-sm text-muted-foreground">
          Surveillance du march&eacute; et d&eacute;tection de projets
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Veille march&eacute;</CardTitle>
          <CardDescription>Bient&ocirc;t disponible</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Rss className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Veille march&eacute; &mdash; Bient&ocirc;t disponible
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Cette fonctionnalit&eacute; int&eacute;grera le scraping de la FAO
              (Feuille des Avis Officiels), le monitoring du registre SIA, la
              d&eacute;tection automatique de nouveaux projets de construction et
              de r&eacute;novation dans le Canton de Vaud.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
