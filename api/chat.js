// Vercel Serverless Function — SamayTalks AI Backend (auto model fallback)
export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      hasKey: Boolean((process.env.GEMINI_API_KEY || '').trim())
    });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY missing in Vercel env vars' });
  }

  const { question, profile, panchang } = req.body || {};
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'Question required' });
  }

  const systemPrompt = `Tum SamayTalks ho — ek warm, simple, Gen-Z friendly Hinglish Vedic astrology assistant.
Rules:
1. Natural Roman-script Hinglish use karo. Heavy Sanskrit ya robotic Hindi mat likho.
2. Seedha aur crisp jawab do (max 2-3 chhoti lines for "text").
3. Sirf diye gaye USER_PROFILE aur PANCHANG facts use karo.
4. Strictly valid JSON return karo with exactly two keys:
   {"text": "simple plain-language Hinglish answer", "why": "short 1-2 line astrology reason"}`;

  const userPayload = `USER_PROFILE: ${JSON.stringify(profile || {})}
TODAY_PANCHANG: ${JSON.stringify(panchang || {})}
USER_QUESTION: ${question.slice(0, 500)}`;

  // Tries newest free-tier Flash models first, then older fallback
  const models = [
    process.env.GEMINI_MODEL,
    'gemini-2.5-flash',
    'gemini-3-flash-preview',
    'gemini-3.5-flash-lite',
    'gemini-3.6-flash'
  ].filter(Boolean);

  let lastError = 'Unknown error';
  for (const model of models) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userPayload }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 300,
              responseMimeType: 'application/json'
            }
          })
        }
      );

      if (!r.ok) {
        const errBody = await r.text();
        lastError = `${model} (${r.status}): ${errBody.slice(0, 180)}`;
        continue;
      }

      const data = await r.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsed = JSON.parse(cleaned);
      return res.status(200).json({
        text: parsed.text || 'Aaj steady pace rakho aur important kaam shubh slot mein plan karo.',
        why: parsed.why || 'Aaj ka Panchang aur aapki birth details ke basis par.',
        model
      });
    } catch (err) {
      lastError = `${model}: ${err.message}`;
    }
  }

  return res.status(502).json({ error: 'All Gemini models failed', detail: lastError });
}
