/**
 * Simplified, stylised outline of South Africa (with Lesotho cut out and the Eswatini notch) for the decorative home-page map.
 * Hand-simplified coordinates: it is a schematic illustration, not survey-grade geography. Real map views use OpenStreetMap tiles.
 */
export const SA_VIEW = { w: 1000, h: 800 };

// [lng, lat], clockwise from the Orange River mouth
const OUTLINE: [number, number][] = [
  [16.45, -28.62], [16.85, -28.2], [17.12, -28.05], [17.5, -28.55], [17.8, -28.8], [18.6, -28.88], [19.3, -28.74], [19.99, -28.5],
  [20.0, -26.5], [20.0, -24.77], [20.35, -25.05], [20.62, -25.45], [20.66, -26.0], [20.62, -26.5], [20.72, -26.85],
  [21.5, -26.86], [22.3, -26.4], [23.0, -25.97], [24.0, -25.75], [25.0, -25.7], [25.62, -25.6], [25.85, -25.2], [26.2, -24.75],
  [26.9, -24.55], [27.25, -23.65], [27.9, -23.0], [28.4, -22.6], [29.0, -22.2], [29.37, -22.2], [30.0, -22.3], [30.9, -22.3], [31.3, -22.4],
  [31.55, -23.2], [31.55, -23.9], [31.98, -24.6], [32.0, -25.0], [31.95, -25.45], [32.0, -25.75],
  [31.4, -25.73], [31.0, -25.9], [30.8, -26.3], [30.85, -26.8], [31.2, -27.2], [31.9, -27.3], [32.1, -26.85],
  [32.89, -26.87], [32.7, -27.6], [32.4, -28.4], [32.1, -28.8], [31.5, -29.3], [31.05, -29.87], [30.45, -30.75], [29.55, -31.63],
  [28.6, -32.35], [27.9, -33.0], [26.9, -33.7], [25.6, -33.97], [24.83, -34.2], [23.9, -34.0], [23.05, -34.05], [22.15, -34.18],
  [21.2, -34.4], [20.0, -34.83], [19.3, -34.6], [18.47, -34.35], [18.42, -33.92], [18.2, -33.4], [17.95, -33.0], [18.3, -32.1],
  [17.9, -31.2], [17.4, -30.3], [16.87, -29.25], [16.6, -28.9],
];
const LESOTHO: [number, number][] = [
  [27.0, -29.6], [27.5, -29.1], [28.25, -28.65], [28.9, -28.85], [29.4, -29.1], [29.4, -29.55], [29.1, -29.95],
  [28.7, -30.45], [28.15, -30.65], [27.5, -30.5], [27.2, -30.15], [26.95, -29.85],
];

const LNG0 = 16.2, LNG1 = 33.2, LAT0 = -22.0, LAT1 = -35.1;
const KX = Math.cos((28.5 * Math.PI) / 180);
const spanX = (LNG1 - LNG0) * KX, spanY = LAT0 - LAT1;
const scale = Math.min((SA_VIEW.w - 40) / spanX, (SA_VIEW.h - 40) / spanY);
const offX = (SA_VIEW.w - spanX * scale) / 2, offY = (SA_VIEW.h - spanY * scale) / 2;

/** Longitude/latitude to SVG viewBox coordinates. */
export function project(lng: number, lat: number): { x: number; y: number } {
  return { x: offX + (lng - LNG0) * KX * scale, y: offY + (LAT0 - lat) * scale };
}

const toPath = (pts: [number, number][]) => pts.map(([lng, lat], i) => { const p = project(lng, lat); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(" ") + " Z";
export const SA_PATH = `${toPath(OUTLINE)} ${toPath(LESOTHO)}`;
export const SA_OUTER_PATH = toPath(OUTLINE);
