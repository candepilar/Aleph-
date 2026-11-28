// Precios Cámara Arbitral de Cereales de Rosario (pizarra), en pesos por tonelada.
// Fuente: https://www.bcr.com.ar/es/mercados/mercado-de-granos/cotizaciones/cotizaciones-locales-0
const URL_PIZ = "https://www.bcr.com.ar/es/mercados/mercado-de-granos/cotizaciones/cotizaciones-locales-0";
const RESPALDO = { fecha: "26/11/2026", soja: 570000, trigo: 297000, maiz: 270725, enVivo: false };
let cache = null;

const num = (s) => Math.round(parseFloat(String(s).replace(/\./g, "").replace(",", ".")));
export function parsearPizarra(html) {
  const t = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
  const fecha = t.match(/Trading date\s+(\d{2}\/\d{2}\/\d{4})/)?.[1];
  const p = (es, en) => {
    const m = t.match(new RegExp(`${es}\\s+${en}\\s+(?:\\$\\s*([\\d.,]+)|S/C)`));
    return m && m[1] ? num(m[1]) : null;
  };
  const d = { fecha, soja: p("Soja", "Soybean"), trigo: p("Trigo", "Wheat"), maiz: p("Maíz", "Yellow corn"), enVivo: true };
  return fecha && (d.soja || d.trigo || d.maiz) ? d : null;
}
export async function pizarraHoy() {
  if (cache && Date.now() - cache.t < 60 * 60 * 1000) return cache.d;
  try {
    const r = await fetch(URL_PIZ, { headers: { "User-Agent": "Mozilla/5.0 (CosechaRuta demo)" } });
    const d = r.ok ? parsearPizarra(await r.text()) : null;
    const out = d ? { ...RESPALDO, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v != null)) } : RESPALDO;
    cache = { t: Date.now(), d: out };
    return out;
  } catch { return RESPALDO; }
}

// Tarifa orientativa de flete de granos (Fetra, febrero 2026): $64.800/t para 400 km.
// Para otras distancias se estima con una curva de costo decreciente por km (aproximación).
export const TARIFA_FETRA = { pesosPorTn400km: 64800, fecha: "feb-2026", fuente: "Fetra" };
export function fleteEstimado(km) {
  return Math.round((TARIFA_FETRA.pesosPorTn400km * Math.pow(Math.max(km, 20) / 400, 0.7)) / 100) * 100;
}
