// Vercel Serverless Function — SamayTalks Daily Panchang Auto-Fetcher
// Computes city-exact Sunrise, Sunset, Rahu Kaal, Abhijit Muhurta, Choghadiya,
// Weekday, Disha Shool, and Lunar Tithi dynamically every day in IST (no API key needed).

const CITIES = {
  'Ahmedabad, Gujarat': { lat: 23.0225, lon: 72.5714 },
  'Mumbai, Maharashtra': { lat: 19.0760, lon: 72.8777 },
  'New Delhi, Delhi': { lat: 28.6139, lon: 77.2090 },
  'Bengaluru, Karnataka': { lat: 12.9716, lon: 77.5946 },
  'Jaipur, Rajasthan': { lat: 26.9124, lon: 75.7873 },
  'Pune, Maharashtra': { lat: 18.5204, lon: 73.8567 },
  'Surat, Gujarat': { lat: 21.1702, lon: 72.8311 },
  'Hyderabad, Telangana': { lat: 17.3850, lon: 78.4867 },
  'Kolkata, West Bengal': { lat: 22.5726, lon: 88.3639 }
};

// Traditional day Choghadiya order by JS getDay() (0=Sun ... 6=Sat)
const CHOGHADIYA_ORDER = {
  0: ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg'],
  1: ['Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit'],
  2: ['Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'],
  3: ['Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh'],
  4: ['Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh'],
  5: ['Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char'],
  6: ['Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal']
};

// Rahu Kaal 1-indexed eighth-part of daylight (0=Sun ... 6=Sat)
const RAHU_SLOT = { 0: 8, 1: 2, 2: 7, 3: 5, 4: 6, 5: 4, 6: 3 };
const DISHA_SHOOL = { 0: 'West', 1: 'East', 2: 'North', 3: 'North', 4: 'South', 5: 'West', 6: 'East' };
const VAAR_NAMES = ['Ravivara (Sun)', 'Somavara (Mon)', 'Mangalvara (Tue)', 'Budhvara (Wed)', 'Guruvara (Thu)', 'Shukravara (Fri)', 'Shanivara (Sat)'];
const TITHI_NAMES = [
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Purnima',
  'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
  'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
  'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Amavasya'
];

const CHOGHADIYA_META = {
  Amrit: { level: 'good', title: 'Best Time · Smooth Flow', advice: 'High-trust conversations, family calls aur important decisions ke liye best window.' },
  Shubh: { level: 'good', title: 'Good Time · Clear Head', advice: 'Emails, study, meetings aur naye kaam start karne ke liye achha window.' },
  Labh: { level: 'good', title: 'Good Time · Work & Trade', advice: 'Follow-ups, business discussions aur productive tasks ke liye supportive time.' },
  Char: { level: 'wait', title: 'Neutral · Travel OK', advice: 'Movement, meetings aur errands ke liye flexible slot.' },
  Udveg: { level: 'wait', title: 'Neutral · Routine Only', advice: 'Pending kaam niptao, bade decisions next green window tak pause rakho.' },
  Rog: { level: 'avoid', title: 'Caution · Go Slow', advice: 'Debates, health stress ya naye risky decisions is slot mein avoid karo.' },
  Kaal: { level: 'avoid', title: 'Wrap-Up Time · Avoid New', advice: 'Routine kaam finish karo; naya risk ya bada commitment next achhe slot pe rakho.' }
};

function deg2rad(d) { return (d * Math.PI) / 180; }
function rad2deg(r) { return (r * 180) / Math.PI; }

// Approximate NOAA sunrise/sunset returning minutes from midnight IST
function calcSunTimesIST(year, month, day, lat, lon) {
  const date = new Date(Date.UTC(year, month - 1, day));
  const start = new Date(Date.UTC(year, 0, 0));
  const dayOfYear = Math.floor((date - start) / 86400000);
  const gamma = (2 * Math.PI / 365) * (dayOfYear - 1);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);

  const zenith = deg2rad(90.833);
  const latR = deg2rad(lat);
  const cosHa = (Math.cos(zenith) / (Math.cos(latR) * Math.cos(decl))) - Math.tan(latR) * Math.tan(decl);
  const ha = rad2deg(Math.acos(Math.max(-1, Math.min(1, cosHa))));

  const tzOffset = 330; // IST +5:30
  const sunriseUTC = 720 - 4 * (lon + ha) - eqtime;
  const sunsetUTC = 720 - 4 * (lon - ha) - eqtime;

  return {
    sunrise: Math.round(sunriseUTC + tzOffset),
    sunset: Math.round(sunsetUTC + tzOffset)
  };
}

function fmtTime(mins) {
  const mNorm = ((mins % 1440) + 1440) % 1440;
  let h = Math.floor(mNorm / 60);
  const m = mNorm % 60;
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${String(m).padStart(2, '0')} ${ap}`;
}

function calcApproxTithi(year, month, day) {
  // Reference New Moon: 2000-01-06 18:14 UTC
  const refMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const nowMs = Date.UTC(year, month - 1, day, 1, 30, 0); // ~07:00 AM IST sunrise
  const synodic = 29.530588853;
  const age = (((nowMs - refMs) / 86400000) % synodic + synodic) % synodic;
  const idx = Math.floor((age / synodic) * 30) % 30;
  const paksha = idx < 15 ? 'Shukla' : 'Krishna';
  return `${paksha} ${TITHI_NAMES[idx]}`;
}

export default function handler(req, res) {
  const cityParam = String(req.query?.city || 'Ahmedabad, Gujarat');
  const coords = CITIES[cityParam] || CITIES['Ahmedabad, Gujarat'];

  // Current IST date
  const nowIST = new Date(Date.now() + 5.5 * 3600 * 1000);
  const year = nowIST.getUTCFullYear();
  const month = nowIST.getUTCMonth() + 1;
  const day = nowIST.getUTCDate();
  const dow = nowIST.getUTCDay();

  const { sunrise, sunset } = calcSunTimesIST(year, month, day, coords.lat, coords.lon);
  const dayLen = sunset - sunrise;
  const part = dayLen / 8;

  const rahuIdx = RAHU_SLOT[dow] - 1;
  const rahuStart = Math.round(sunrise + rahuIdx * part);
  const rahuEnd = Math.round(sunrise + (rahuIdx + 1) * part);

  const midDay = (sunrise + sunset) / 2;
  const abhijitHalf = Math.round(dayLen / 30);
  const abhijitStart = Math.round(midDay - abhijitHalf);
  const abhijitEnd = Math.round(midDay + abhijitHalf);

  const chogList = CHOGHADIYA_ORDER[dow];
  const slots = [];
  for (let i = 0; i < 8; i++) {
    const start = Math.round(sunrise + i * part);
    const end = Math.round(sunrise + (i + 1) * part);
    const label = chogList[i];
    const meta = CHOGHADIYA_META[label] || CHOGHADIYA_META.Udveg;
    if (i === rahuIdx) {
      slots.push({
        start, end,
        label: 'Rahu Kaal',
        range: `${fmtTime(start)} – ${fmtTime(end)}`,
        level: 'avoid',
        title: 'Rahu Kaal · Hold Karo',
        advice: 'Naya deal, signing ya serious argument is slot mein avoid karna smart rahega.'
      });
    } else {
      slots.push({
        start, end,
        label,
        range: `${fmtTime(start)} – ${fmtTime(end)}`,
        level: meta.level,
        title: meta.title,
        advice: meta.advice
      });
    }
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dateLabel = `${days[dow]}, ${day} ${months[month - 1]}`;
  const fullDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
  return res.status(200).json({
    city: cityParam,
    date: fullDate,
    dateLabel,
    vaar: VAAR_NAMES[dow],
    tithi: calcApproxTithi(year, month, day),
    dishaShool: DISHA_SHOOL[dow],
    sunrise,
    sunset,
    sunriseLabel: fmtTime(sunrise),
    sunsetLabel: fmtTime(sunset),
    rahuKaal: `${fmtTime(rahuStart)} – ${fmtTime(rahuEnd)}`,
    abhijit: `${fmtTime(abhijitStart)} – ${fmtTime(abhijitEnd)}`,
    slots
  });
}
