"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { addNote } from "@/lib/actions";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NOTE_TYPES } from "@/lib/constants";
import { Send } from "lucide-react";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      <Send className="h-4 w-4 mr-2" />
      {pending ? "Envoi..." : "Ajouter"}
    </Button>
  );
}

export function AddNoteForm({ prospectId }: { prospectId: string }) {
  const addNoteWithId = addNote.bind(null, prospectId);

  const [_state, formAction] = useActionState(
    async (_prev: unknown, formData: FormData) => {
      await addNoteWithId(formData);
      return { success: true };
    },
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="contenu">Nouvelle note</Label>
        <Textarea
          id="contenu"
          name="contenu"
          placeholder="Ajouter une note, un compte-rendu d'appel..."
          required
          rows={3}
        />
      </div>
      <div className="flex items-center gap-3">
        <Select name="type" defaultValue="note">
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(NOTE_TYPES).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <SubmitButton />
      </div>
    </form>
  );
}
