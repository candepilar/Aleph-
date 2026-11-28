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

  return {
    origen: origen ? ORIGENES[origen] : null,
    destino: destino ? TERMINALES[destino] : TERMINALES["timbues"],
    destinoDefault: !destino,
    camiones: nCamiones ? parseInt(nCamiones[1], 10) : 1,
    grano,
  };
}
