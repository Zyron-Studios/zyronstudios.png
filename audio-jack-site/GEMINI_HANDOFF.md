# Audio Jack: connecting Gemini (presented by kemakoded)

All AI in the app is called just "AI". Everything lives in one block at the top of the script in `index.html`: search for `AJ_CONFIG`.

## Fastest way to turn the AI on (testing)
```js
gemini:{apiKey:'AQ.Ab8RN6Li2GlmnTy_8elEfX9U2yH5l8Qw7cg2tBKSLgitnTpVpQ', model:'gemini-2.5-flash'},
```
Save, reload, the AI badge shows "AI on". The app calls Google's Gemini API directly. A key inside a web page can be seen by anyone, so use this for your own testing and the producer demo only, and restrict the key in Google AI Studio / Cloud Console (HTTP referrer restriction).

## Production way (key stays secret)
1. Set `googleClientId` (OAuth Web client ID, authorised JS origin = your site URL). Users then see "Continue with Google"; signed out, the AI stays off and only preset layouts work.
2. Set `aiEndpoint` to your backend URL. The app POSTs `{prompt, format:"json", app:"audio-jack", studio:"kemakoded"}` with `Authorization: Bearer <Google ID token>` and expects `{text:"<json string>"}` or `{json:{...}}`. 401/403 = signed out, 429 = rate limited.
3. Your backend verifies the ID token (audience = your client ID), then calls Gemini with your secret key:
```js
import {OAuth2Client} from 'google-auth-library';
const oa=new OAuth2Client(CLIENT_ID);
app.post('/ai',async(req,res)=>{
  try{await oa.verifyIdToken({idToken:(req.headers.authorization||'').slice(7),audience:CLIENT_ID});}catch{return res.sendStatus(401);}
  const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
   {method:'POST',headers:{'content-type':'application/json','x-goog-api-key':process.env.GEMINI_KEY},
    body:JSON.stringify({contents:[{parts:[{text:req.body.prompt}]}],generationConfig:{responseMimeType:'application/json'}})});
  const j=await r.json();res.json({text:j.candidates?.[0]?.content?.parts?.[0]?.text||'{}'});});
```
Enable CORS for your site. Check Google's docs for current model names.

## Ads (revenue)
`ads:{enabled:true, secs:5, perDownload:1, toRemoveWatermark:2, show:null}`
- Every download plays 1 ad first. Turning off the Audio Jack sound tag needs 2 ads (stays off for that session).
- Right now a 5-second placeholder ad plays. To use a real network, set `show` to an async function `({index,total,reason}) => true` that shows a rewarded ad (AdMob via your Capacitor wrapper, AdSense, Unity...) and returns true only when it was fully watched.
- Set `enabled:false` to switch ads off.

## Audio Jack sound tag
Exports carry a short chime at the start. For a spoken "Audio Jack" tag, put an mp3/wav on your host and set `watermarkUrl:'tag.mp3'`.

## Other
`demoVideo`/`demoPoster` replace the animated tutorial with a real clip. Host the folder on HTTPS (Netlify, Vercel, Cloudflare Pages). iPad: Share > Add to Home Screen.
