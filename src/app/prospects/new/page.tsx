import { ProspectForm } from "@/components/prospect-form";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function NewProspectPage() {
  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <Link
        href="/prospects"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux prospects
      </Link>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Nouveau prospect
        </h1>
        <p className="text-sm text-muted-foreground">
          Ajouter un prescripteur au fichier de prospection
        </p>
      </div>

      <ProspectForm />
    </div>
  );
}
