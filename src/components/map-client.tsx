"use client";

import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getCoords } from "@/lib/vd-coords";
import { PROSPECT_TYPES, getTypeColor } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────

type ProspectPin = {
  id: string;
  nomEntreprise: string;
  type: "architecte" | "decorateur" | "poseur";
  ville: string | null;
  score: number;
  statutPipeline: string;
};

type CityGroup = {
  ville: string;
  coords: [number, number];
  prospects: ProspectPin[];
};

// ─── Icon factory ─────────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  architecte: "#3b82f6",   // blue-500
  decorateur: "#a855f7",   // purple-500
  poseur:     "#f97316",   // orange-500
};

function makeIcon(type: string, count: number) {
  const color = TYPE_COLORS[type] ?? "#6b7280";
  const size = count > 1 ? 36 : 28;
  return L.divIcon({
    html: `
      <div style="
        width:${size}px;height:${size}px;
        background:${color};
        border:2px solid rgba(255,255,255,0.85);
        border-radius:50%;
        display:flex;align-items:center;justify-content:center;
        color:#fff;font-size:${count > 1 ? 11 : 0}px;font-weight:700;
        box-shadow:0 2px 6px rgba(0,0,0,0.4);
        cursor:pointer;
      ">${count > 1 ? count : ""}</div>`,
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function MapClient({
  prospects,
}: {
  prospects: ProspectPin[];
}) {
  const [filter, setFilter] = useState<string>("all");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const visible = filter === "all" ? prospects : prospects.filter((p) => p.type === filter);

  // Group by city
  const byCity = new Map<string, CityGroup>();
  for (const p of visible) {
    const coords = getCoords(p.ville);
    if (!coords) continue;
    const key = p.ville!.toLowerCase().trim();
    if (!byCity.has(key)) {
      byCity.set(key, { ville: p.ville!, coords, prospects: [] });
    }
    byCity.get(key)!.prospects.push(p);
  }

  const groups = Array.from(byCity.values());
  const mapped = visible.filter((p) => getCoords(p.ville));
  const unmapped = visible.filter((p) => !getCoords(p.ville));

  // Dominant type per city group
  function dominantType(group: CityGroup): string {
    const counts: Record<string, number> = {};
    for (const p of group.prospects) counts[p.type] = (counts[p.type] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  const TYPES = ["architecte", "decorateur", "poseur"] as const;
  const typeCounts: Record<string, number> = {};
  for (const p of visible) typeCounts[p.type] = (typeCounts[p.type] ?? 0) + 1;

  return (
    <div className="flex flex-col gap-4">
      {/* Filter bar */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={() => setFilter("all")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
            filter === "all"
              ? "bg-primary text-primary-foreground border-primary"
              : "border-border text-muted-foreground hover:bg-muted"
          }`}
        >
          Tous ({visible.length})
        </button>
        {TYPES.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(filter === t ? "all" : t)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
              filter === t
                ? "text-white border-transparent"
                : "border-border text-muted-foreground hover:bg-muted"
            }`}
            style={filter === t ? { background: TYPE_COLORS[t] } : {}}
          >
            {PROSPECT_TYPES[t]} ({typeCounts[t] ?? 0})
          </button>
        ))}
      </div>

      {/* Map */}
      <div className="rounded-xl overflow-hidden border border-border" style={{ height: 540 }}>
        <MapContainer
          center={[46.5197, 6.6323]}
          zoom={10}
          style={{ height: "100%", width: "100%", background: "#1a1a2e" }}
          zoomControl={true}
        >
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://carto.com">CARTO</a>'
            maxZoom={19}
          />
          {groups.map((group) => (
            <Marker
              key={group.ville}
              position={group.coords}
              icon={makeIcon(dominantType(group), group.prospects.length)}
            >
              <Popup minWidth={220} maxWidth={300}>
                <div className="space-y-1">
                  <p className="font-semibold text-sm text-foreground mb-2">
                    {group.ville}{" "}
                    <span className="text-muted-foreground font-normal">
                      — {group.prospects.length} prospect{group.prospects.length > 1 ? "s" : ""}
                    </span>
                  </p>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {group.prospects
                      .sort((a, b) => b.score - a.score)
                      .map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 py-0.5">
                          <a
                            href={`/prospects/${p.id}`}
                            className="text-xs text-blue-400 hover:underline truncate max-w-[160px]"
                            target="_blank"
                            rel="noreferrer"
                          >
                            {p.nomEntreprise}
                          </a>
                          <span
                            className="text-xs font-mono shrink-0"
                            style={{ color: TYPE_COLORS[p.type] }}
                          >
                            {p.score}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* Stats bar */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
        <span>
          <span className="font-mono text-foreground">{mapped.length}</span> sur carte
        </span>
        {unmapped.length > 0 && (
          <span>
            <span className="font-mono text-foreground">{unmapped.length}</span> ville(s) non géolocalisée(s)
          </span>
        )}
        <div className="flex items-center gap-3 ml-auto">
          {TYPES.map((t) => (
            <span key={t} className="flex items-center gap-1">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full"
                style={{ background: TYPE_COLORS[t] }}
              />
              {PROSPECT_TYPES[t]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
