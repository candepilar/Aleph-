import { ORIGENES, TERMINALES, normalizar } from "./lugares.js";

const GRANOS = ["soja", "maiz", "trigo", "girasol", "sorgo", "cebada"];

// Busca la clave más larga que aparezca en el texto (evita que "san martin" gane a "puerto general san martin")
function buscar(texto, tabla, excluir = []) {
  const claves = Object.keys(tabla)
    .filter((k) => !excluir.includes(k))
    .sort((a, b) => b.length - a.length);
  for (const k of claves) {
    if (new RegExp(`(^|\\s)${k}(\\s|$)`).test(texto)) return k;
  }
  return null;
}

export function interpretar(mensaje) {
  const t = normalizar(mensaje);

  // "rosario" puede ser destino; los orígenes no incluyen Rosario.
  const origen = buscar(t, ORIGENES);
  const destino = buscar(t, TERMINALES);

  const nCamiones = t.match(/(\d+)\s*(camion|camiones)/);
  const grano = GRANOS.find((g) => t.includes(g)) || null;

  // Cupo STOP: "cupo manana de 6 a 8", "turno hoy a las 22", "cupo pasado manana 5 hs"
  let cupo = null;
  if (/(cupo|turno|stop)/.test(t)) {
    const dia = /pasado manana/.test(t) ? 2 : /manana/.test(t) ? 1 : 0;
    const rango = t.match(/de (\d{1,2})(?:\s*(?:hs|h))? a (\d{1,2})/);
    const una = t.match(/(?:a las|las|desde las|desde|de) (\d{1,2})(?:\s*(?:hs|h))?/) || t.match(/(\d{1,2})\s*(?:hs|h)\b/);
    if (rango) cupo = { dia, desde: +rango[1], hasta: +rango[2] };
    else if (una) cupo = { dia, desde: +una[1], hasta: (+una[1] + 2) % 24 };
    if (cupo && (cupo.desde > 23 || cupo.hasta > 23)) cupo = null;
  }

  return {
    origen: origen ? ORIGENES[origen] : null,
    destino: destino ? TERMINALES[destino] : TERMINALES["timbues"],
    destinoDefault: !destino,
    camiones: nCamiones ? parseInt(nCamiones[1], 10) : 1,
    grano,
    cupo,
  };
}
