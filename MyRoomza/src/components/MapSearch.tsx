"use client";

import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { List, Map as MapIcon, MapPinOff, Search } from "lucide-react";
import type * as Leaflet from "leaflet";
import { ResidenceCardView, zar, type CardData } from "./ResidenceCardView";
import { MAP_ATTRIBUTION, MAP_TILE_URL } from "@/lib/mapConfig";

export interface MapItem extends CardData { lat: number; lng: number }

/**
 * Map A: nationwide / search-results map. Shows every residence returned by the current search that has stored
 * coordinates, clustered, and keeps the list and markers in sync.
 */
export function MapSearch({ items, unmapped }: { items: MapItem[]; unmapped: CardData[] }) {
  const [view, setView] = useState<"list" | "map">("list");
  const [selected, setSelected] = useState<string | null>(null);
  const [areaIds, setAreaIds] = useState<Set<string> | null>(null); // ids inside the visible map area, when "search this area" is used
  const [moved, setMoved] = useState(false);
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const markers = useRef<Map<string, Leaflet.Marker>>(new Map());
  const clusterRef = useRef<Leaflet.MarkerClusterGroup | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const cardRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const [ready, setReady] = useState(false);
  const suppressMove = useRef(true);

  const visible = useMemo(() => (areaIds ? items.filter((i) => areaIds.has(i.id)) : items), [items, areaIds]);

  // Initialise the map once.
  useEffect(() => {
    let cancelled = false;
    // Dynamic chunk loads can fail transiently on slow connections, so retry once before giving up.
    const load = async () => {
      try {
        const L = (await import("leaflet")).default as typeof Leaflet;
        (window as unknown as { L: typeof Leaflet }).L = L;
        await import("leaflet.markercluster");
        return L;
      } catch {
        await new Promise((r) => setTimeout(r, 600));
        const L = (await import("leaflet")).default as typeof Leaflet;
        (window as unknown as { L: typeof Leaflet }).L = L;
        await import("leaflet.markercluster");
        return L;
      }
    };
    (async () => {
      const L = await load();
      if (cancelled || !mapEl.current || mapRef.current) return;
      LRef.current = L;
      const map = L.map(mapEl.current, { zoomControl: true, scrollWheelZoom: true }).setView([-29, 25], 5);
      L.tileLayer(MAP_TILE_URL, { attribution: MAP_ATTRIBUTION, maxZoom: 19 }).addTo(map);
      map.on("moveend", () => { if (suppressMove.current) { suppressMove.current = false; return; } setMoved(true); });
      mapRef.current = map;
      clusterRef.current = L.markerClusterGroup({
        showCoverageOnHover: false, maxClusterRadius: 50,
        iconCreateFunction: (c) => L.divIcon({ html: `<span>${c.getChildCount()}</span>`, className: "mr-cluster", iconSize: [44, 44] }),
      });
      map.addLayer(clusterRef.current);
      setReady(true);
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  // Keep Leaflet's size in sync with its container (desktop layout, window resize, sidebar changes).
  useEffect(() => {
    const el = mapEl.current;
    if (!ready || !el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => mapRef.current?.invalidateSize());
    ro.observe(el);
    const t = window.setTimeout(() => mapRef.current?.invalidateSize(), 150);
    return () => { ro.disconnect(); window.clearTimeout(t); };
  }, [ready]);

  const selectedRef = useRef<string | null>(null);
  const itemsById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  // The active state lives inside the icon HTML (not a class added afterwards). Leaflet rewrites a marker's
  // inner HTML whenever it refreshes the icon (cluster zoom/spiderfy), which used to wipe a manually added class.
  const pinIcon = useCallback((it: MapItem, active: boolean) => {
    const L = LRef.current!;
    return L.divIcon({ className: "mr-pin-wrap", html: `<span class="mr-pin${active ? " mr-pin-active" : ""}">${zar.format(it.price).replace(/\s/g, "")}</span>`, iconSize: [64, 30], iconAnchor: [32, 30] });
  }, []);
  const appliedActive = useRef<string | null>(null);
  const applyHighlight = useCallback(() => {
    if (!LRef.current) return;
    const next = selectedRef.current;
    const prev = appliedActive.current;
    if (prev && prev !== next) { const it = itemsById.get(prev), m = markers.current.get(prev); if (it && m) m.setIcon(pinIcon(it, false)); }
    if (next) { const it = itemsById.get(next), m = markers.current.get(next); if (it && m) m.setIcon(pinIcon(it, true)); }
    appliedActive.current = next;
  }, [itemsById, pinIcon]);

  const select = useCallback((id: string, from: "map" | "list") => {
    setSelected(id);
    selectedRef.current = id;
    const m = markers.current.get(id);
    if (from === "list" && m && mapRef.current && clusterRef.current) {
      clusterRef.current.zoomToShowLayer(m, () => { m.openPopup(); applyHighlight(); });
    }
    if (from === "map") cardRefs.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [applyHighlight]);

  // (Re)build markers whenever the visible set changes.
  useEffect(() => {
    const L = LRef.current, map = mapRef.current, cluster = clusterRef.current;
    if (!ready || !L || !map || !cluster) return;
    cluster.clearLayers();
    markers.current.clear();
    appliedActive.current = null;
    for (const it of visible) {
      const icon = pinIcon(it, it.id === selectedRef.current);
      if (it.id === selectedRef.current) appliedActive.current = it.id;
      const marker = L.marker([it.lat, it.lng], { icon, title: it.name, keyboard: true, alt: `${it.name}, ${zar.format(it.price)} per month` });
      marker.bindPopup(buildPopup(it), { maxWidth: 260, minWidth: 220 });
      marker.on("click", () => select(it.id, "map"));
      markers.current.set(it.id, marker);
      cluster.addLayer(marker);
    }
    if (!areaIds && visible.length) {
      suppressMove.current = true;
      map.fitBounds(L.latLngBounds(visible.map((v) => [v.lat, v.lng] as [number, number])), { padding: [40, 40], maxZoom: 12 });
    }
  }, [visible, ready, areaIds, select, pinIcon]);

  // Highlight the selected marker (also re-applied when clusters expand and markers get created).
  useEffect(() => {
    selectedRef.current = selected;
    applyHighlight();
    const c = clusterRef.current;
    c?.on("animationend spiderfied", applyHighlight);
    return () => { c?.off("animationend spiderfied", applyHighlight); };
  }, [selected, visible, ready, applyHighlight]);

  // The map is created while hidden on mobile (List tab), so recompute its size and refit once it is shown.
  useEffect(() => {
    if (view !== "map") return;
    const t = setTimeout(() => {
      const L = LRef.current, map = mapRef.current;
      map?.invalidateSize();
      if (L && map && !areaIds && visible.length) {
        suppressMove.current = true;
        map.fitBounds(L.latLngBounds(visible.map((v) => [v.lat, v.lng] as [number, number])), { padding: [40, 40], maxZoom: 12 });
      }
    }, 80);
    return () => clearTimeout(t);
  }, [view, ready, visible, areaIds]);

  const searchArea = () => {
    const b = mapRef.current?.getBounds();
    if (!b) return;
    setAreaIds(new Set(items.filter((i) => b.contains([i.lat, i.lng])).map((i) => i.id)));
    setMoved(false);
  };

  return (
    <div className="relative">
      <div role="group" aria-label="Switch between list and map" className="mb-3 grid grid-cols-2 gap-1 rounded-xl border border-line bg-white p-1 shadow-card lg:hidden">
        {(["list", "map"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold ${view === v ? "bg-royal-600 text-white" : "text-navy-900 hover:bg-royal-50"}`}>
            {v === "list" ? <List size={16} aria-hidden /> : <MapIcon size={16} aria-hidden />} {v === "list" ? `List (${visible.length})` : "Map"}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:h-[calc(100dvh-13rem)] lg:min-h-[32rem] lg:grid-cols-[minmax(22rem,27rem)_1fr]">
        <section aria-label="Results list" className={`${view === "list" ? "block" : "hidden"} min-h-0 lg:block lg:overflow-y-auto lg:pr-2`}>
          <p className="mb-3 text-sm text-muted" role="status" aria-live="polite">
            {visible.length} mapped {visible.length === 1 ? "residence" : "residences"}{areaIds ? " in this map area" : ""}
            {areaIds && <button className="ml-2 font-semibold text-royal-700 underline" onClick={() => setAreaIds(null)}>Show all</button>}
          </p>
          <ul className="space-y-4">
            {visible.map((it) => (
              <li key={it.id} ref={(el) => { if (el) cardRefs.current.set(it.id, el); }}
                onMouseEnter={() => setSelected(it.id)} onClick={() => select(it.id, "list")}
                className="scroll-mt-4 cursor-pointer" data-testid="map-card" data-id={it.id}>
                <ResidenceCardView c={it} selected={selected === it.id} stretch={false} />
              </li>
            ))}
          </ul>
          {visible.length === 0 && <p className="card p-6 text-center text-muted">No mapped residences match. Try removing filters{areaIds ? " or showing all areas" : ""}.</p>}
          {unmapped.length > 0 && (
            <div className="mt-6 rounded-2xl border border-line bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-navy-900"><MapPinOff size={16} aria-hidden /> {unmapped.length} result{unmapped.length === 1 ? "" : "s"} without a confirmed map location</p>
              <ul className="mt-2 space-y-1 text-sm">{unmapped.map((u) => <li key={u.id}><Link className="font-semibold text-royal-700 underline" href={`/residences/${u.slug}`}>{u.name}</Link> <span className="text-muted">({u.location})</span></li>)}</ul>
            </div>
          )}
        </section>

        <section aria-label="Map" className={`${view === "map" ? "block" : "hidden"} relative overflow-hidden rounded-2xl border border-line shadow-card lg:block`}>
          <div ref={mapEl} className="h-[calc(100dvh-16rem)] min-h-[22rem] w-full lg:h-full" role="application" aria-label="Map of residences. A list of the same residences is available in the results list." />
          {moved && (
            <button type="button" onClick={searchArea} className="btn btn-primary absolute left-1/2 top-3 z-[500] -translate-x-1/2 shadow-lift"><Search size={16} aria-hidden /> Search this area</button>
          )}
          {!ready && <div className="skeleton absolute inset-0" aria-hidden />}
        </section>
      </div>
    </div>
  );
}

/** Popup content is built with DOM APIs and textContent, never innerHTML, so listing text cannot inject markup. */
function buildPopup(it: MapItem): HTMLElement {
  const root = document.createElement("div");
  root.className = "mr-popup";
  if (it.image) {
    const img = document.createElement("img");
    img.src = it.image.url; img.alt = it.image.alt; img.loading = "lazy";
    root.appendChild(img);
  }
  const h = document.createElement("strong"); h.textContent = it.name; root.appendChild(h);
  const loc = document.createElement("span"); loc.textContent = it.location; root.appendChild(loc);
  const price = document.createElement("b"); price.textContent = `From ${zar.format(it.price)} per month`; root.appendChild(price);
  if (it.approximate) { const a = document.createElement("em"); a.textContent = "Approximate location"; root.appendChild(a); }
  const a = document.createElement("a"); a.href = `/residences/${it.slug}`; a.textContent = "View details"; root.appendChild(a);
  return root;
}
