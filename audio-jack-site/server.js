// Audio Jack backend (by kemakoded)
// 1) serves the website from /public
// 2) POST /ai  -> asks Gemini and returns { text }
// The Gemini key lives ONLY in the GEMINI_API_KEY environment variable. It never goes in the website files.
import express from "express";
import cors from "cors";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const {
  GEMINI_API_KEY,
  GEMINI_MODEL = "gemini-2.5-flash",
  GOOGLE_CLIENT_ID,          // optional: set it to require Google sign-in for /ai
  ALLOWED_ORIGIN,            // optional: e.g. https://audio-jack.onrender.com (leave empty to allow any)
  PORT = 3000,
} = process.env;

if (!GEMINI_API_KEY) {
  console.warn("WARNING: GEMINI_API_KEY is not set. /ai will answer 503 until you add it.");
}
const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

const app = express();
app.set("trust proxy", 1);
app.use(cors(ALLOWED_ORIGIN ? { origin: ALLOWED_ORIGIN.split(",").map((s) => s.trim()) } : {}));
app.use(express.json({ limit: "64kb" }));

// very small in-memory rate limit: 20 requests per minute per visitor
const hits = new Map();
function limited(key) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < 60_000)) hits.delete(k);
  return arr.length > 20;
}

// optional Google sign-in check (only when GOOGLE_CLIENT_ID is set)
async function verifyGoogle(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  try {
    const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(token));
    if (!r.ok) return null;
    const j = await r.json();
    if (j.aud !== GOOGLE_CLIENT_ID) return null;
    return j.sub || null;
  } catch {
    return null;
  }
}

app.get("/health", (_req, res) => res.json({ ok: true, ai: !!ai }));

app.post("/ai", async (req, res) => {
  try {
    let who = req.ip;
    if (GOOGLE_CLIENT_ID) {
      const sub = await verifyGoogle(req);
      if (!sub) return res.status(401).json({ error: "Sign in required" });
      who = sub;
    }
    if (limited(who)) return res.status(429).json({ error: "Too many requests" });
    if (!ai) return res.status(503).json({ error: "AI is not configured on the server" });

    const prompt = req.body && req.body.prompt;
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 20000) {
      return res.status(400).json({ error: "A prompt (text, under 20000 characters) is required" });
    }

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    res.json({ text: response.text ?? "{}" });
  } catch (err) {
    console.error("Gemini error:", err && err.message ? err.message : err);
    const code = err && (err.status || err.code);
    res.status(code === 429 ? 429 : 502).json({ error: "Gemini request failed" });
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => console.log(`Audio Jack running on port ${PORT}`));
