// Lluvia de los últimos 3 días y pronóstico de los próximos 3, desde Open-Meteo (gratis, sin API key).
export async function lluvia(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&daily=precipitation_sum,precipitation_probability_max` +
    `&past_days=3&forecast_days=4&timezone=America%2FArgentina%2FBuenos_Aires`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const d = await r.json();
  const fechas = d.daily.time;
  const mm = d.daily.precipitation_sum.map((x) => x ?? 0);
  const prob = d.daily.precipitation_probability_max.map((x) => x ?? 0);
  // Índices 0..2 = pasado, 3 = hoy, 4..6 = próximos días
  return {
    pasado: fechas.slice(0, 3).map((f, i) => ({ fecha: f, mm: mm[i] })),
    hoy: { fecha: fechas[3], mm: mm[3], prob: prob[3] },
    proximos: fechas.slice(4).map((f, i) => ({ fecha: f, mm: mm[i + 4], prob: prob[i + 4] })),
  };
}
