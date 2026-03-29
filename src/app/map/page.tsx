import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Map } from "lucide-react";

export default function MapPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Map className="h-6 w-6" />
          Carte
        </h1>
        <p className="text-sm text-muted-foreground">
          Visualisation g&eacute;ographique des prospects
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Carte interactive</CardTitle>
          <CardDescription>Bient&ocirc;t disponible</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Map className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">
              Carte interactive &mdash; Bient&ocirc;t disponible
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Cette fonctionnalit&eacute; affichera vos prospects sur une carte
              interactive du Canton de Vaud. Vous pourrez visualiser la
              r&eacute;partition g&eacute;ographique, identifier les zones de
              concentration et planifier vos visites.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
