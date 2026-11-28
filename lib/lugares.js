// Coordenadas aproximadas (centro de cada localidad / zona de terminales).
// Origen: localidades productoras de la zona núcleo. Destino: terminales del Gran Rosario.

export const ORIGENES = {
  "casilda": { nombre: "Casilda", lat: -33.044, lon: -61.168 },
  "marcos juarez": { nombre: "Marcos Juárez", lat: -32.697, lon: -62.106 },
  "venado tuerto": { nombre: "Venado Tuerto", lat: -33.746, lon: -61.969 },
  "canada de gomez": { nombre: "Cañada de Gómez", lat: -32.816, lon: -61.395 },
  "firmat": { nombre: "Firmat", lat: -33.459, lon: -61.483 },
  "arequito": { nombre: "Arequito", lat: -33.147, lon: -61.469 },
  "totoras": { nombre: "Totoras", lat: -32.584, lon: -61.168 },
  "las rosas": { nombre: "Las Rosas", lat: -32.476, lon: -61.58 },
  "armstrong": { nombre: "Armstrong", lat: -32.782, lon: -61.603 },
  "rufino": { nombre: "Rufino", lat: -34.268, lon: -62.712 },
  "pergamino": { nombre: "Pergamino", lat: -33.889, lon: -60.573 },
  "bell ville": { nombre: "Bell Ville", lat: -32.626, lon: -62.689 },
  "leones": { nombre: "Leones", lat: -32.661, lon: -62.297 },
  "pujato": { nombre: "Pujato", lat: -33.017, lon: -61.043 },
  "chabas": { nombre: "Chabás", lat: -33.246, lon: -61.357 },
  "carcarana": { nombre: "Carcarañá", lat: -32.857, lon: -61.153 },
  "el trebol": { nombre: "El Trébol", lat: -32.2, lon: -61.701 },
  "corral de bustos": { nombre: "Corral de Bustos", lat: -33.282, lon: -62.184 },
  "san nicolas": { nombre: "San Nicolás", lat: -33.33, lon: -60.226 },
};

export const TERMINALES = {
  "timbues": { nombre: "Timbúes", lat: -32.667, lon: -60.79, empresas: "COFCO, Dreyfus y Renova" },
  "puerto general san martin": { nombre: "Puerto Gral. San Martín", lat: -32.716, lon: -60.733 },
  "san martin": { nombre: "Puerto Gral. San Martín", lat: -32.716, lon: -60.733 },
  "san lorenzo": { nombre: "San Lorenzo", lat: -32.745, lon: -60.737 },
  "rosario": { nombre: "Rosario (puerto)", lat: -32.95, lon: -60.63 },
  "general lagos": { nombre: "General Lagos", lat: -33.112, lon: -60.567 },
  "arroyo seco": { nombre: "Arroyo Seco", lat: -33.155, lon: -60.508 },
};

export function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Distancia en línea recta (km)
export function distanciaKm(a, b) {
  const R = 6371;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
