// Generates public/images/hero.svg: an ORIGINAL illustrated dusk scene of a student residence block.
// It is artwork, not a photograph. Replace public/images/hero.jpg with licensed photography and
// set HERO_IMAGE in src/config/site.ts to use it.
import fs from "node:fs";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const W = 1920, H = 1080;
const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`);
out.push(`<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050d24"/><stop offset=".55" stop-color="#14306b"/><stop offset=".85" stop-color="#6b5a8a"/><stop offset="1" stop-color="#e8795a"/></linearGradient>
<radialGradient id="glow" cx=".72" cy=".78" r=".5"><stop offset="0" stop-color="#ffb08a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb08a" stop-opacity="0"/></radialGradient>
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b2a52"/><stop offset="1" stop-color="#26396b"/></linearGradient>
<linearGradient id="wall2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f1a38"/><stop offset="1" stop-color="#17264d"/></linearGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1633"/><stop offset="1" stop-color="#050b1c"/></linearGradient>
</defs>`);
out.push(`<rect width="${W}" height="${H}" fill="url(#sky)"/><rect width="${W}" height="${H}" fill="url(#glow)"/>`);
for (let i = 0; i < 70; i++) out.push(`<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${(rnd() * 1.4 + 0.3).toFixed(1)}" fill="#fff" opacity="${(rnd() * 0.6 + 0.15).toFixed(2)}"/>`);

// distant skyline
let x = -20;
while (x < W) {
  const w = 60 + rnd() * 110, h = 120 + rnd() * 330;
  out.push(`<rect x="${x.toFixed(0)}" y="${(800 - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="#0e1b40" opacity=".85"/>`);
  for (let wy = 800 - h + 14; wy < 780; wy += 22) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (rnd() > 0.72) out.push(`<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="7" height="9" fill="#ffd9a0" opacity=".45"/>`);
  x += w + 6 + rnd() * 20;
}

function block(bx, by, bw, bh, fill, cols, rows, lit, balconies) {
  out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${fill}"/>`);
  out.push(`<rect x="${bx}" y="${by}" width="${bw}" height="10" fill="#0a1330"/>`);
  const cw = bw / cols, rh = (bh - 30) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = bx + c * cw + cw * 0.18, wy = by + 24 + r * rh + rh * 0.16, ww = cw * 0.64, wh = rh * 0.62;
    const on = rnd() < lit;
    out.push(`<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww.toFixed(1)}" height="${wh.toFixed(1)}" rx="2" fill="${on ? (rnd() > 0.25 ? "#ffd493" : "#ffe9c4") : "#0b1430"}" opacity="${on ? (0.75 + rnd() * 0.25).toFixed(2) : 0.9}"/>`);
    if (balconies && c % 2 === 0) out.push(`<rect x="${(wx - 4).toFixed(1)}" y="${(wy + wh).toFixed(1)}" width="${(ww + 8).toFixed(1)}" height="4" fill="#0a1330" opacity=".8"/>`);
  }
}
block(1010, 330, 330, 520, "url(#wall2)", 6, 11, 0.45, false);
block(1180, 190, 560, 660, "url(#wall)", 10, 14, 0.55, true);
block(1620, 330, 300, 520, "url(#wall2)", 6, 11, 0.4, false);
// entrance canopy + light
out.push(`<rect x="1420" y="800" width="160" height="50" fill="#0a1330"/><rect x="1440" y="812" width="120" height="38" fill="#ffd9a0" opacity=".9"/>`);
out.push(`<ellipse cx="1500" cy="860" rx="260" ry="22" fill="#ffb98a" opacity=".22"/>`);
// ground + trees
out.push(`<rect y="850" width="${W}" height="${H - 850}" fill="url(#ground)"/>`);
for (const [tx, s] of [[120, 1.3], [330, 1], [560, 1.5], [780, 1.1], [980, 1.25], [1160, 0.9]]) {
  out.push(`<rect x="${tx - 6}" y="${850 - 60 * s}" width="12" height="${60 * s}" fill="#050b1c"/><ellipse cx="${tx}" cy="${850 - 100 * s}" rx="${58 * s}" ry="${78 * s}" fill="#08142c"/>`);
}
// lamps
for (const lx of [900, 1380, 1700]) out.push(`<rect x="${lx}" y="760" width="4" height="100" fill="#050b1c"/><circle cx="${lx + 2}" cy="758" r="7" fill="#ffd9a0"/><circle cx="${lx + 2}" cy="758" r="34" fill="#ffd9a0" opacity=".15"/>`);
out.push(`</svg>`);
fs.mkdirSync("public/images", { recursive: true });
fs.writeFileSync("public/images/hero.svg", out.join("\n"));
console.log("hero.svg written", out.join("").length, "bytes");
