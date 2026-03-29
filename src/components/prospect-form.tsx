"use client";

import { createProspect } from "@/lib/actions";
import {
  PROSPECT_TYPES,
  SPECIALISATIONS,
  SOURCES,
} from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Save } from "lucide-react";

export function ProspectForm() {
  return (
    <form action={createProspect} className="space-y-6">
      {/* Informations principales */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations principales</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nomEntreprise">
                Nom de l&apos;entreprise <span className="text-red-400">*</span>
              </Label>
              <Input
                id="nomEntreprise"
                name="nomEntreprise"
                required
                placeholder="Ex: Atelier Design SA"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type">
                Type <span className="text-red-400">*</span>
              </Label>
              <Select name="type" required defaultValue="architecte">
                <SelectTrigger id="type">
                  <SelectValue placeholder="S&eacute;lectionner" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PROSPECT_TYPES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Adresse */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Adresse</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adresse">Adresse</Label>
            <Input id="adresse" name="adresse" placeholder="Rue et num&eacute;ro" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="codePostal">Code postal</Label>
              <Input
                id="codePostal"
                name="codePostal"
                placeholder="1000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ville">Ville</Label>
              <Input
                id="ville"
                name="ville"
                placeholder="Lausanne"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Contact */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Contact</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="telephone">T&eacute;l&eacute;phone</Label>
              <Input
                id="telephone"
                name="telephone"
                type="tel"
                placeholder="+41 21 000 00 00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="contact@entreprise.ch"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Web & R&eacute;seaux */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Web & R&eacute;seaux sociaux</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="siteWeb">Site web</Label>
            <Input
              id="siteWeb"
              name="siteWeb"
              type="url"
              placeholder="https://www.entreprise.ch"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="instagram">Instagram</Label>
              <Input
                id="instagram"
                name="instagram"
                placeholder="@entreprise"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="linkedinEntreprise">LinkedIn</Label>
              <Input
                id="linkedinEntreprise"
                name="linkedinEntreprise"
                placeholder="URL du profil"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* D&eacute;tails */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">D&eacute;tails</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tailleEquipe">Taille de l&apos;&eacute;quipe</Label>
              <Input
                id="tailleEquipe"
                name="tailleEquipe"
                type="number"
                min={1}
                placeholder="10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="anneeCreation">Ann&eacute;e de cr&eacute;ation</Label>
              <Input
                id="anneeCreation"
                name="anneeCreation"
                type="number"
                min={1800}
                max={new Date().getFullYear()}
                placeholder="2015"
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Sp&eacute;cialisations</Label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {Object.entries(SPECIALISATIONS).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    name="specialisations"
                    value={key}
                    className="rounded border-border"
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <Select name="source" defaultValue="manual">
              <SelectTrigger id="source">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SOURCES).map(([key, label]) => (
                  <SelectItem key={key} value={key}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg">
          <Save className="h-4 w-4 mr-2" />
          Cr&eacute;er le prospect
        </Button>
      </div>
    </form>
  );
}
