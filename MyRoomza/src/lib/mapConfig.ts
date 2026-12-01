/**
 * Map tiles. Defaults to OpenStreetMap's public tile server, which is fine for development and light use but
 * subject to OSM's tile usage policy. For production traffic set NEXT_PUBLIC_MAP_TILE_URL to a commercial provider
 * (MapTiler, Mapbox, Stadia) and restrict that provider's key by domain. Attribution must be kept.
 */
export const MAP_TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MAP_ATTRIBUTION = process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
