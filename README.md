# SamayTalks — Launch-Ready PWA Kit

## 5-Minute Deploy (GitHub + Vercel)

1. Create a new GitHub repo named `samaytalks`.
2. Upload all files from this folder (`index.html`, `manifest.json`, `sw.js`, `vercel.json`, `api/chat.js`, `backend/`).
3. Go to **vercel.com** → **Add New Project** → import `samaytalks` → click **Deploy**.
4. Inside Vercel → **Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Google AI Studio API key
5. Redeploy once — your **Poochein** tab now runs live AI answers in Hinglish without exposing your API key.

## Upgrading to Exact Astronomical Kundli
Deploy `backend/vedic_api.py` on Render or Railway (`uvicorn vedic_api:app --host 0.0.0.0 --port $PORT`) using `backend/requirements.txt` for real **Swiss Ephemeris (Lahiri)** Kundli calculations.

## Adding Custom Domain
Once ready, point `samaytalks.in` (or `samaytalks.com`) in **Vercel → Settings → Domains**.

## Automatic Daily Panchang (`/api/panchang`)
Included and wired automatically — zero extra API keys required. Every day, it calculates city-exact Sunrise, Sunset, Rahu Kaal, Abhijit Muhurta, Choghadiya blocks, Weekday, Disha Shool, and approximate Lunar Tithi in IST.
