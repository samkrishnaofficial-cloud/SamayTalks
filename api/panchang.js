// Vercel Serverless Function — SamayTalks Daily 24-Hour Panchang (Day + Night Choghadiya)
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

// Traditional Day Choghadiya order by JS getDay() (0=Sun ... 6=Sat)
const DAY_CHOGHADIYA = {
  0: ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg'],
  1: ['Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit'],
  2: ['Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'],
  3: ['Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh'],
  4: ['Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh'],
  5: ['Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog', 'Udveg', 'Char'],
  6: ['Kaal', 'Shubh', 'Rog', 'Udveg', 'Char', 'Labh', 'Amrit', 'Kaal']
};

// Traditional Night Choghadiya order by JS getDay() (0=Sun ... 6=Sat)
const NIGHT_CHOGHADIYA = {
  0: ['Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh'],
  1: ['Char', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Char'],
  2: ['Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Char', 'Rog', 'Kaal'],
  3: ['Udveg', 'Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg'],
  4: ['Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit'],
  5: ['Rog', 'Kaal', 'Labh', 'Udveg', 'Shubh', 'Amrit', 'Char', 'Rog'],
  6: ['Labh', 'Udveg', 'Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh']
};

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
  Amrit: { level: 'good', title: 'Best Time · Smooth Flow', advice: 'Important talks, decisions aur positive kaam ke liye best window.' },
  Shubh: { level: 'good', title: 'Good Time · Clear Head', advice: 'Planning, family talks, study aur naye kaam ke liye achha window.' },
  Labh: { level: 'good', title: 'Good Time · Work & Gain', advice: 'Follow-ups, business discussions aur productive kaam ke liye supportive.' },
  Char: { level: 'wait', title: 'Neutral · Travel OK', advice: 'Movement, errands aur casual meetings ke liye flexible slot.' },
  Udveg: { level: 'wait', title: 'Neutral · Routine Only', advice: 'Pending kaam niptao, bade decisions next green window tak pause rakho.' },
  Rog: { level: 'avoid', title: 'Caution · Go Slow', advice: 'Debates, stress ya risky decisions is slot mein avoid karo.' },
  Kaal: { level: 'avoid', title: 'Hold · Avoid New Risk', advice: 'Rest ya routine kaam rakho; naya commitment next achhe slot pe rakho.' }
};

function deg2rad(d) { return (d * Math.PI) / 180; }
function rad2deg(r) { return (r * 180) / Math.PI; }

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

  const tzOffset = 330;
  return {
    sunrise: Math.round(720 - 4 * (lon + ha) - eqtime + tzOffset),
    sunset: Math.round(720 - 4 * (lon - ha) - eqtime + tzOffset)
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
  const refMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const nowMs = Date.UTC(year, month - 1, day, 1, 30, 0);
  const synodic = 29.530588853;
  const age = (((nowMs - refMs) / 86400000) % synodic + synodic) % synodic;
  const idx = Math.floor((age / synodic) * 30) % 30;
  const paksha = idx < 15 ? 'Shukla' : 'Krishna';
  return `${paksha} ${TITHI_NAMES[idx]}`;
}

export default function handler(req, res) {
  const cityParam = String(req.query?.city || 'Ahmedabad, Gujarat');
  const coords = CITIES[cityParam] || CITIES['Ahmedabad, Gujarat'];

  const nowIST = new Date(Date.now() + 5.5 * 3600 * 1000);
  const year = nowIST.getUTCFullYear();
  const month = nowIST.getUTCMonth() + 1;
  const day = nowIST.getUTCDate();
  const dow = nowIST.getUTCDay();

  const { sunrise, sunset } = calcSunTimesIST(year, month, day, coords.lat, coords.lon);
  const nextSunrise = sunrise + 1440;
  const dayPart = (sunset - sunrise) / 8;
  const nightPart = (nextSunrise - sunset) / 8;

  const rahuIdx = RAHU_SLOT[dow] - 1;
  const rahuStart = Math.round(sunrise + rahuIdx * dayPart);
  const rahuEnd = Math.round(sunrise + (rahuIdx + 1) * dayPart);

  const midDay = (sunrise + sunset) / 2;
  const abhijitHalf = Math.round((sunset - sunrise) / 30);
  const abhijitStart = Math.round(midDay - abhijitHalf);
  const abhijitEnd = Math.round(midDay + abhijitHalf);

  const slots = [];
  // 8 Day slots
  for (let i = 0; i < 8; i++) {
    const start = Math.round(sunrise + i * dayPart);
    const end = Math.round(sunrise + (i + 1) * dayPart);
    const label = DAY_CHOGHADIYA[dow][i];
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
        title: `Day ${label} · ${meta.title.split('·')[1].trim()}`,
        advice: meta.advice
      });
    }
  }
  // 8 Night slots
  for (let i = 0; i < 8; i++) {
    const start = Math.round(sunset + i * nightPart);
    const end = Math.round(sunset + (i + 1) * nightPart);
    const label = NIGHT_CHOGHADIYA[dow][i];
    const meta = CHOGHADIYA_META[label] || CHOGHADIYA_META.Udveg;
    slots.push({
      start, end,
      label: `Night ${label}`,
      range: `${fmtTime(start)} – ${fmtTime(end)}`,
      level: meta.level,
      title: `Night ${label} · ${meta.title.split('·')[1].trim()}`,
      advice: meta.advice
    });
  }

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=7200');
  return res.status(200).json({
    city: cityParam,
    date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    dateLabel: `${days[dow]}, ${day} ${months[month - 1]}`,
    vaar: VAAR_NAMES[dow],
    tithi: calcApproxTithi(year, month, day),
    dishaShool: DISHA_SHOOL[dow],
    sunrise,
    sunset,
    nextSunrise,
    sunriseLabel: fmtTime(sunrise),
    sunsetLabel: fmtTime(sunset),
    rahuKaal: `${fmtTime(rahuStart)} – ${fmtTime(rahuEnd)}`,
    abhijit: `${fmtTime(abhijitStart)} – ${fmtTime(abhijitEnd)}`,
    slots
  });
}
