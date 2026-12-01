// Generates original, stylised city illustrations (SVG) in the MyRoomza palette.
// Run: node scripts/make-city-art.mjs   -> writes public/images/cities/*.svg and public/images/demo/room.svg
// These are illustrations, not photographs. Replace any file with a licensed photo of the same name to upgrade it.
import fs from "node:fs";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "images");
fs.mkdirSync(path.join(OUT, "cities"), { recursive: true });
fs.mkdirSync(path.join(OUT, "demo"), { recursive: true });

const W = 1200, H = 900;
const rng = (seed) => { let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 7); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// [slug, style, palette] palettes: [skyTop, skyMid, glow, far, mid, near]
const P = {
  dusk:   ["#071433", "#1c47b8", "#ff9a6b", "#2b4a9a", "#17306e", "#0b1f4b"],
  coral:  ["#0b1f4b", "#3d71ee", "#ffb58a", "#4a64b8", "#233f86", "#0e2557"],
  dawn:   ["#12306b", "#5d86f3", "#ffd2a8", "#6e8fdc", "#34569f", "#14336f"],
  teal:   ["#071433", "#1f5fa8", "#ffc38f", "#3c78b8", "#1b4a82", "#0a2a5a"],
  violet: ["#0b1f4b", "#5a4fc9", "#ff9a8a", "#6c63cf", "#3b3a98", "#1b1f63"],
};
const CITIES = {
  johannesburg: ["highrise", "dusk"], sandton: ["highrise", "coral"], midrand: ["highrise", "dawn"], soweto: ["town", "coral"],
  pretoria: ["town", "violet"], "kempton-park": ["town", "dawn"], benoni: ["town", "dusk"], boksburg: ["town", "coral"], germiston: ["town", "teal"],
  roodepoort: ["town", "dawn"], vanderbijlpark: ["town", "teal"],
  durban: ["coast", "coral"], pietermaritzburg: ["hills", "dawn"], "richards-bay": ["coast", "teal"],
  "cape-town": ["mountain", "coral"], stellenbosch: ["mountain", "violet"], bellville: ["mountain", "dusk"], george: ["mountain", "teal"],
  gqeberha: ["coast", "dusk"], "east-london": ["coast", "dawn"], makhanda: ["hills", "violet"], alice: ["hills", "dawn"], mthatha: ["hills", "coral"],
  bloemfontein: ["plains", "coral"], welkom: ["plains", "dawn"], polokwane: ["plains", "violet"], makhado: ["hills", "teal"],
  mbombela: ["hills", "violet"], secunda: ["plains", "dusk"], emalahleni: ["plains", "coral"],
  rustenburg: ["hills", "dusk"], potchefstroom: ["town", "dawn"], mahikeng: ["plains", "teal"], kimberley: ["plains", "coral"], upington: ["plains", "violet"],
};

function windows(r, x, y, w, h, lit) {
  let s = "";
  for (let yy = y + 14; yy < y + h - 10; yy += 18) for (let xx = x + 8; xx < x + w - 10; xx += 14)
    if (r() < lit) s += `<rect x="${xx.toFixed(0)}" y="${yy.toFixed(0)}" width="6" height="9" rx="1" fill="#ffd9a0" opacity="${(0.55 + r() * 0.45).toFixed(2)}"/>`;
  return s;
}
function blocks(r, base, minH, maxH, minW, maxW, color, lit, opacity = 1) {
  let s = "", x = -20;
  while (x < W + 20) {
    const w = minW + r() * (maxW - minW), h = minH + r() * (maxH - minH), y = base - h;
    s += `<g opacity="${opacity}"><rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${color}"/>`;
    if (r() < 0.22) s += `<rect x="${(x + w / 2 - 2).toFixed(0)}" y="${(y - 26).toFixed(0)}" width="4" height="26" fill="${color}"/>`;
    if (lit) s += windows(r, x, y, w, h, lit);
    s += "</g>";
    x += w + 3 + r() * 6;
  }
  return s;
}
function ridge(r, base, amp, color, opacity, step = 60, flatTop = false) {
  let d = `M-20 ${H} L-20 ${base}`;
  for (let x = -20; x <= W + 40; x += step) d += ` L${x} ${(base - r() * amp).toFixed(0)}`;
  if (flatTop) { const x0 = 330 + r() * 120; d = `M-20 ${H} L-20 ${base} L${x0 - 160} ${base - 40} L${x0 - 90} ${base - amp * 1.9} L${x0 + 330} ${base - amp * 1.95} L${x0 + 420} ${base - 40} L${W + 40} ${base - 20}`; }
  return `<path d="${d} L${W + 40} ${H} Z" fill="${color}" opacity="${opacity}"/>`;
}
function waves(r, y0, color) {
  let s = "";
  for (let k = 0; k < 4; k++) {
    const y = y0 + k * 34, a = 10 + k * 3;
    let d = `M-20 ${y}`;
    for (let x = -20; x <= W + 60; x += 120) d += ` Q${x + 30} ${y - a} ${x + 60} ${y} T${x + 120} ${y}`;
    s += `<path d="${d} L${W + 60} ${H} L-20 ${H} Z" fill="${color}" opacity="${0.35 + k * 0.18}"/>`;
  }
  return s;
}
function trees(r, base, color, n, size) {
  let s = "";
  for (let i = 0; i < n; i++) { const x = r() * W, h = size * (0.7 + r() * 0.8); s += `<rect x="${(x - 2).toFixed(0)}" y="${(base - h * 0.5).toFixed(0)}" width="4" height="${(h * 0.5).toFixed(0)}" fill="${color}"/><circle cx="${x.toFixed(0)}" cy="${(base - h * 0.7).toFixed(0)}" r="${(h * 0.38).toFixed(0)}" fill="${color}"/>`; }
  return s;
}

function city(slug, style, pal) {
  const r = rng(slug), [top, mid, glow, far, midc, near] = P[pal];
  const sunX = 200 + r() * 800, sunY = 330 + r() * 80;
  let body = "";
  if (style === "highrise") {
    body += blocks(r, 640, 160, 380, 40, 80, far, 0, 0.55);
    body += blocks(r, 720, 200, 520, 46, 92, midc, 0.18);
    body += blocks(r, 820, 120, 300, 60, 120, near, 0.3);
  } else if (style === "mountain") {
    body += ridge(r, 560, 120, far, 0.7, 80, true);
    body += ridge(r, 680, 80, midc, 1, 70);
    body += blocks(r, 800, 40, 110, 40, 90, near, 0.25);
    body += trees(r, 840, near, 16, 46);
  } else if (style === "coast") {
    body += ridge(r, 600, 60, far, 0.6, 90);
    body += blocks(r, 690, 120, 300, 40, 74, midc, 0.2);
    body += `<rect x="0" y="690" width="${W}" height="${H - 690}" fill="${near}"/>` + waves(r, 700, "#3d71ee") + `<path d="M0 ${H - 90} Q300 ${H - 130} 600 ${H - 100} T1200 ${H - 110} V${H} H0Z" fill="#f2d9a8" opacity="0.9"/>`;
  } else if (style === "hills") {
    body += ridge(r, 540, 110, far, 0.6, 100);
    body += ridge(r, 650, 90, midc, 1, 90);
    body += blocks(r, 790, 40, 120, 44, 96, near, 0.25);
    body += trees(r, 830, near, 20, 44);
  } else if (style === "plains") {
    body += `<path d="M-20 640 L240 600 L300 560 L360 600 L1220 650 V${H} H-20Z" fill="${far}" opacity="0.6"/>`;
    body += blocks(r, 740, 50, 170, 44, 90, midc, 0.18);
    body += `<rect x="0" y="740" width="${W}" height="${H - 740}" fill="${near}"/>` + trees(r, 790, near, 14, 38);
  } else {
    body += ridge(r, 600, 70, far, 0.5, 100);
    body += blocks(r, 720, 60, 190, 46, 100, midc, 0.2);
    body += blocks(r, 810, 40, 120, 56, 110, near, 0.3);
    body += trees(r, 850, near, 22, 48);
  }
  const stars = Array.from({ length: 36 }, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 330).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of ${slug.replace(/-/g, " ")}">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff1d6"/><stop offset=".35" stop-color="${glow}" stop-opacity=".9"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>${stars}
<circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="230" fill="url(#sun)"/><circle cx="${sunX.toFixed(0)}" cy="${sunY.toFixed(0)}" r="46" fill="#fff1d6" opacity=".95"/>
${body}
<rect width="${W}" height="${H}" fill="url(#sky)" opacity="0.06"/></svg>`;
}

for (const [slug, [style, pal]] of Object.entries(CITIES)) fs.writeFileSync(path.join(OUT, "cities", `${slug}.svg`), city(slug, style, pal));

fs.writeFileSync(path.join(OUT, "demo", "room.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of a student room">
<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0f5ff"/><stop offset="1" stop-color="#dbe3f0"/></linearGradient>
<linearGradient id="win" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d86f3"/><stop offset="1" stop-color="#ffd2a8"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/><rect y="690" width="${W}" height="210" fill="#c9d4ea"/><rect y="686" width="${W}" height="8" fill="#b4c2e0"/>
<rect x="720" y="130" width="360" height="330" rx="10" fill="#fff"/><rect x="738" y="148" width="324" height="294" rx="4" fill="url(#win)"/><path d="M900 148V442M738 295H1062" stroke="#fff" stroke-width="10"/>
<circle cx="800" cy="360" r="30" fill="#fff1d6" opacity=".9"/>
<rect x="90" y="470" width="470" height="230" rx="18" fill="#0b1f4b"/><rect x="90" y="450" width="470" height="70" rx="26" fill="#1c47b8"/><rect x="110" y="430" width="150" height="60" rx="22" fill="#fff"/><rect x="90" y="700" width="14" height="40" fill="#071433"/><rect x="546" y="700" width="14" height="40" fill="#071433"/>
<rect x="650" y="560" width="400" height="22" rx="6" fill="#12306b"/><rect x="670" y="582" width="14" height="118" fill="#071433"/><rect x="1016" y="582" width="14" height="118" fill="#071433"/>
<rect x="760" y="470" width="150" height="90" rx="8" fill="#071433"/><rect x="770" y="478" width="130" height="68" rx="4" fill="#3d71ee"/><rect x="822" y="560" width="26" height="8" fill="#071433"/>
<path d="M980 560 L1010 470 L1040 470" stroke="#d9441f" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M1000 440 L1058 440 L1040 480 L1018 480Z" fill="#ffb58a"/>
<rect x="1110" y="600" width="46" height="90" rx="6" fill="#0b1f4b"/><path d="M1133 600 C1100 560 1110 520 1133 500 C1156 520 1166 560 1133 600Z" fill="#2f9e6e"/></svg>`);
console.log("wrote", Object.keys(CITIES).length, "city illustrations + room");
