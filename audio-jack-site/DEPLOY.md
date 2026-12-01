# Deploy Audio Jack on Render (website + AI in one service)

## What is in this folder
- `public/`        the Audio Jack website (index.html, icons, manifest, sw.js). Already set to call `/ai` on the same address.
- `server.js`      serves the website and answers `POST /ai` using Gemini.
- `package.json`   tells Render what to install and how to start.
- `.gitignore`     keeps `node_modules` and `.env` out of GitHub.
- `.env.example`   a template. Not used by Render.

## 1. Put it on GitHub
Upload everything in this folder to the ROOT of your repo (so `package.json` and `server.js` sit at the top, next to the `public` folder). If your repo already has an old index.html at the top, delete it: the site now lives in `public/`.
Do NOT upload a `.env` file.

## 2. Render
New > Web Service > pick your repo, then:
- Language: Node
- Build Command: `npm install`
- Start Command: `npm start`
- Instance type: Free is fine to start (it sleeps when idle, so the first AI call after a quiet spell can take ~30 s).

## 3. Where the API key goes (the only place)
Render > your service > **Environment** > Add Environment Variable:
- Key: `GEMINI_API_KEY`
- Value: your Gemini key from Google AI Studio
Save. Render redeploys. The key is never in GitHub and never in the website.

Optional variables: `GEMINI_MODEL` (default gemini-2.5-flash), `ALLOWED_ORIGIN` (your Render URL, to stop other sites using your endpoint), `GOOGLE_CLIENT_ID` (only if you also add Google sign-in; set the same ID as `googleClientId` in `public/index.html`).

## 4. Check it works
- Open `https://YOUR-SERVICE.onrender.com/health`. It should show `{"ok":true,"ai":true}`. If `ai` is false the key is missing or misspelled.
- Open the site, type a beat description, press Build.

## If the website is hosted somewhere else
Only host this as the API, and in that site's index.html change `aiEndpoint:'/ai'` to `aiEndpoint:'https://YOUR-SERVICE.onrender.com/ai'`, and set `ALLOWED_ORIGIN` on Render to that site's address.

## If you ever leaked a key
Delete it in Google AI Studio and make a new one. Then update the Render variable.
