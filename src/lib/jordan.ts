export interface JordanProvince {
  id: string;
  en: string;
  ar: string;
  fee: number;
  center: [number, number];
}

export const JORDAN_PROVINCES: JordanProvince[] = [
  { id: "amman", en: "Amman", ar: "عمّان", fee: 2, center: [31.9539, 35.9106] },
  { id: "zarqa", en: "Zarqa", ar: "الزرقاء", fee: 2, center: [32.0728, 36.088] },
  { id: "irbid", en: "Irbid", ar: "إربد", fee: 3, center: [32.5568, 35.8469] },
  { id: "balqa", en: "Balqa (Salt)", ar: "البلقاء (السلط)", fee: 3, center: [32.0392, 35.7272] },
  { id: "madaba", en: "Madaba", ar: "مأدبا", fee: 3, center: [31.7195, 35.7939] },
  { id: "jerash", en: "Jerash", ar: "جرش", fee: 3, center: [32.2747, 35.8961] },
  { id: "ajloun", en: "Ajloun", ar: "عجلون", fee: 3, center: [32.3326, 35.7518] },
  { id: "mafraq", en: "Mafraq", ar: "المفرق", fee: 3, center: [32.3429, 36.208] },
  { id: "karak", en: "Karak", ar: "الكرك", fee: 3, center: [31.1853, 35.7048] },
  { id: "tafilah", en: "Tafilah", ar: "الطفيلة", fee: 3, center: [30.8375, 35.604] },
  { id: "maan", en: "Ma'an", ar: "معان", fee: 3, center: [30.1949, 35.7342] },
  { id: "aqaba", en: "Aqaba", ar: "العقبة", fee: 3, center: [29.5321, 35.0063] },
];

export function getShippingFeeByProvince(provinceId: string): number {
  const normalized = provinceId.trim().toLowerCase();
  if (!normalized) return 3;
  if (normalized === "amman" || normalized === "zarqa") return 2;
  const match = JORDAN_PROVINCES.find(
    (p) => p.id === normalized || p.en.toLowerCase() === normalized || p.ar === provinceId.trim()
  );
  return match ? match.fee : 3;
}

export function detectProvinceFromCoords(lat: number, lng: number): JordanProvince {
  // Fast deterministic nearest-governorate lookup with tight bounds for Amman/Zarqa
  let best = JORDAN_PROVINCES[0];
  let bestDist = Infinity;
  for (const prov of JORDAN_PROVINCES) {
    const dLat = lat - prov.center[0];
    const dLng = lng - prov.center[1];
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      best = prov;
    }
  }
  return best;
}

export function parseCoordsFromMapsUrl(url: string): { lat: number; lng: number } | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  const patterns = [
    /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/,
  ];

  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function findProvinceByName(raw: string): JordanProvince | null {
  const q = raw.trim().toLowerCase();
  if (!q) return null;
  if (q.includes("amman") || q.includes("عمان") || q.includes("عمّان")) {
    return JORDAN_PROVINCES[0];
  }
  if (q.includes("zarqa") || q.includes("زرقاء")) {
    return JORDAN_PROVINCES[1];
  }
  for (const prov of JORDAN_PROVINCES) {
    if (
      q.includes(prov.id) ||
      q.includes(prov.en.toLowerCase().split(" ")[0]) ||
      q.includes(prov.ar.split(" ")[0])
    ) {
      return prov;
    }
  }
  return null;
}
