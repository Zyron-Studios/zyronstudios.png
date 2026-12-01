"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/mapConfig";
import { Field } from "./forms";

/** Click-to-place map pin for the listing wizard. Writes into the lat/lng inputs (which can also be typed). */
export function LocationPicker({ lat, lng }: { lat: number | null; lng: number | null }) {
  const el = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ lat: string; lng: string }>({ lat: lat?.toString() ?? "", lng: lng?.toString() ?? "" });
  const markerRef = useRef<Leaflet.Marker | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default as typeof Leaflet;
      if (cancelled || !el.current || mapRef.current) return;
      LRef.current = L;
      const start: [number, number] = lat != null && lng != null ? [lat, lng] : [-29, 25];
      const map = L.map(el.current, { scrollWheelZoom: false }).setView(start, lat != null ? 15 : 5);
      L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
      mapRef.current = map;
      const place = (p: [number, number]) => {
        if (markerRef.current) markerRef.current.setLatLng(p);
        else markerRef.current = L.marker(p, { draggable: true, title: "Residence location" }).addTo(map).on("dragend", (ev) => { const ll = (ev.target as Leaflet.Marker).getLatLng(); setPos({ lat: ll.lat.toFixed(6), lng: ll.lng.toFixed(6) }); });
      };
      if (lat != null && lng != null) place([lat, lng]);
      map.on("click", (ev: Leaflet.LeafletMouseEvent) => { place([ev.latlng.lat, ev.latlng.lng]); setPos({ lat: ev.latlng.lat.toFixed(6), lng: ev.latlng.lng.toFixed(6) }); });
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; markerRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTo = (la: string, ln: string) => {
    const a = Number(la), b = Number(ln);
    if (la && ln && Number.isFinite(a) && Number.isFinite(b) && mapRef.current && LRef.current) {
      if (markerRef.current) markerRef.current.setLatLng([a, b]); else markerRef.current = LRef.current.marker([a, b], { draggable: true }).addTo(mapRef.current);
      mapRef.current.setView([a, b], 15);
    }
  };

  return (
    <div className="space-y-3">
      <div ref={el} className="h-64 w-full overflow-hidden rounded-xl border border-line" role="application" aria-label="Map. Click to place the residence pin. You can also type coordinates below." />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Latitude" name="lat" inputMode="decimal" value={pos.lat} onChange={(e) => { setPos((p) => ({ ...p, lat: e.target.value })); moveTo(e.target.value, pos.lng); }} placeholder="-25.7487" />
        <Field label="Longitude" name="lng" inputMode="decimal" value={pos.lng} onChange={(e) => { setPos((p) => ({ ...p, lng: e.target.value })); moveTo(pos.lat, e.target.value); }} placeholder="28.2380" />
      </div>
      <p className="text-xs text-muted">Click the map or drag the pin. Leave blank if you prefer not to be shown on the map; the listing will then say it has no confirmed map location.</p>
    </div>
  );
}
