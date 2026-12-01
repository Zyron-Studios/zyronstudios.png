"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/mapConfig";

export interface MapInstitution { name: string; campus: string; lat: number; lng: number; verified: boolean; km: number }
interface Props { name: string; area: string; lat: number; lng: number; approximate: boolean; institutions: MapInstitution[] }

/**
 * Map B: the individual residence location map. Shows only THIS residence (plus optional linked institutions).
 * Approximate locations render as an area circle, not a pin, so no exact address is implied.
 */
export function ResidenceMap({ name, area, lat, lng, approximate, institutions }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let map: Leaflet.Map | null = null;
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default as typeof Leaflet;
      if (cancelled || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false, dragging: true }).setView([lat, lng], approximate ? 14 : 15);
      L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
      const pts: [number, number][] = [[lat, lng]];

      if (approximate) {
        L.circle([lat, lng], { radius: 450, color: "#d9441f", weight: 2, fillColor: "#d9441f", fillOpacity: 0.15 }).addTo(map).bindTooltip(`${name} (approximate area)`);
      } else {
        L.marker([lat, lng], { title: name, alt: name, icon: L.divIcon({ className: "mr-pin-wrap", html: `<span class="mr-pin mr-pin-active">Residence</span>`, iconSize: [84, 30], iconAnchor: [42, 30] }) }).addTo(map).bindTooltip(name);
      }
      for (const i of institutions) {
        const p: [number, number] = [i.lat, i.lng];
        pts.push(p);
        L.marker(p, { title: i.name, alt: i.name, icon: L.divIcon({ className: "mr-pin-wrap", html: `<span class="mr-pin" style="background:#2557d6">${i.name.length > 18 ? i.name.slice(0, 16) + "…" : i.name}</span>`, iconSize: [140, 30], iconAnchor: [70, 30] }) })
          .addTo(map).bindTooltip(`${i.name}, ${i.campus}${i.verified ? "" : " (approximate campus location)"}`);
        L.polyline([[lat, lng], p], { color: "#2557d6", weight: 2, dashArray: "6 8", opacity: 0.8 }).addTo(map);
      }
      if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [48, 48], maxZoom: 15 });
      setReady(true);
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [lat, lng, approximate, name, institutions]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-line">
      <div ref={el} className="h-80 w-full sm:h-96" role="application" aria-label={`Map showing the location of ${name} in ${area}. Location details are also given in text below the map.`} />
      {!ready && <div className="skeleton absolute inset-0" aria-hidden />}
    </div>
  );
}
