// Ingreso diario de camiones a la zona portuaria de Rosario (Up River), publicado por la
// Bolsa de Comercio de Rosario: camiones en playas hasta las 7:00 hs.
// Fuente: https://www.bcr.com.ar/es/mercados/mercado-de-granos/informacion-comercial/informacion-comercial
const URL_BCR = "https://www.bcr.com.ar/es/mercados/mercado-de-granos/informacion-comercial/informacion-comercial";

// Último dato leído a mano (respaldo si la página no responde)
const RESPALDO = { fecha: "27/11/26", total: 5688, semanaAnterior: 3508, anioAnterior: 3762, varSemana: 62, varAnio: 51,
  granos: { soja: 1721, maiz: 1172, trigo: 2722 }, enVivo: false };

let cache = null;
const num = (s) => parseInt(String(s).replace(/\./g, ""), 10);

export function parsearBCR(html) {
  const t = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
  const fecha = (t.match(/zona portuaria de Rosario\s*\|?\s*(\d{2}\/\d{2}\/\d{2})/) || t.match(/(\d{2}\/\d{2}\/\d{2})/))?.[1];
  const tot = t.match(/Total\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(-?\d+)%\s+(-?\d+)%/);
  if (!fecha || !tot) return null;
  const g = (n) => num(t.match(new RegExp(`${n}\\s+([\\d.]+)\\s+[\\d.]+`))?.[1] ?? 0);
  return { fecha, total: num(tot[1]), semanaAnterior: num(tot[2]), anioAnterior: num(tot[3]),
    varSemana: +tot[4], varAnio: +tot[5], granos: { soja: g("Soja"), maiz: g("Maíz"), trigo: g("Trigo") }, enVivo: true };
}

export async function camionesHoy() {
  if (cache && Date.now() - cache.t < 30 * 60 * 1000) return cache.d;
  try {
    const r = await fetch(URL_BCR, { headers: { "User-Agent": "Mozilla/5.0 (CosechaRuta demo)" } });
    const d = r.ok ? parsearBCR(await r.text()) : null;
    const out = d || RESPALDO;
    cache = { t: Date.now(), d: out };
    return out;
  } catch {
    return RESPALDO;
  }
}
