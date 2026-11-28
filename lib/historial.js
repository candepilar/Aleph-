// Busca la última tormenta fuerte REAL en la localidad (últimos 92 días, Open-Meteo)
// y calcula cómo habría estado el camino al día siguiente.
import { estadoCamino } from "./motor.js";
export async function ultimaTormenta(lat, lon, umbral = 25) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=precipitation_sum&past_days=92&forecast_days=1&timezone=America%2FArgentina%2FBuenos_Aires`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  const d = (await r.json()).daily;
  const mm = d.precipitation_sum.map((x) => x ?? 0);
  let idx = -1;
  for (let i = mm.length - 2; i >= 3; i--) if (mm[i] >= umbral) { idx = i; break; }
  if (idx < 0) { const max = Math.max(...mm.slice(3, -1)); idx = mm.lastIndexOf(max); }
  if (idx < 3 || mm[idx] <= 0) return null;
  // Estado del camino a la mañana siguiente a la tormenta
  const clima = {
    pasado: [mm[idx - 2], mm[idx - 1], mm[idx]].map((x, k) => ({ fecha: d.time[idx - 2 + k], mm: x })),
    hoy: { fecha: d.time[idx + 1], mm: mm[idx + 1] || 0 },
  };
  const camino = estadoCamino(clima);
  const total7 = mm.slice(Math.max(0, idx - 6), idx + 1).reduce((a, b) => a + b, 0);
  return { fecha: d.time[idx], mm: Math.round(mm[idx]), mm7dias: Math.round(total7), caminoAlDiaSiguiente: camino,
    serie: d.time.slice(Math.max(0, idx - 6), idx + 4).map((f, k) => ({ fecha: f, mm: Math.round(mm[Math.max(0, idx - 6) + k] * 10) / 10 })) };
}
