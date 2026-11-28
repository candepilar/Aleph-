// Cerebro del WhatsApp: entiende el mensaje y responde. Lo usan /api/whatsapp (Green API) y /api/mensaje (demo web).
import { interpretar } from "./parse.js";
import { recomendar, textoWhatsApp } from "./motor.js";
import { ORIGENES, normalizar, distanciaKm } from "./lugares.js";

const SB = "https://kwfatuawwvsjhnyqnkjl.supabase.co/rest/v1/maquinas";
const SBK = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3ZmF0dWF3d3ZzamhueXFua2psIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzODQ0ODksImV4cCI6MjA5MTk2MDQ4OX0.T-9dHu5Od4_XwrWW5WtYOMj2sbkmjCSpVXZM_hwCA3c";
const SBH = { apikey: SBK, Authorization: "Bearer " + SBK, "Content-Type": "application/json" };
const ROSARIO = { nombre: "Rosario", lat: -32.95, lon: -60.65 };

const TIPOS = [
  ["cosechadora", "Cosechadora"], ["sembradora", "Sembradora"], ["pulverizadora", "Pulverizadora"], ["mosquito", "Pulverizadora"],
  ["tolva", "Tolva / camión"], ["camion", "Tolva / camión"], ["embolsadora", "Embolsadora"], ["dron", "Dron"], ["drone", "Dron"], ["silobolsa", "Insumo"], ["semilla", "Insumo"], ["insumo", "Insumo"], ["fertilizante", "Insumo"], ["inoculante", "Insumo"],
];
const PIEZAS = [["rodamiento", 0.9], ["correa", 1.2], ["sensor", 0.4], ["filtro", 0.6], ["cadena", 3.5], ["fusible", 0.1], ["rele", 0.2]];

export const AYUDA =
  "Hola 👋 Soy *Cosecha Ruta*. Podés escribirme:\n\n" +
  "🎫 *Llegar al puerto*\n_\"Tengo cupo mañana de 6 a 8 en Timbúes, 3 camiones de soja desde Casilda\"_\n\n" +
  "🚜 *Buscar maquinaria*\n_\"Busco cosechadora cerca de Firmat\"_\n\n" +
  "📣 *Publicar tu máquina*\n_\"Publico cosechadora en Arequito, Servicios Rossi, u$s 80/ha\"_\n\n";

function buscarLocalidad(t, excluir) {
  const claves = Object.keys(ORIGENES).sort((a, b) => b.length - a.length);
  for (const k of claves) if (k !== excluir && new RegExp(`(^|\\s)${k}(\\s|$)`).test(t)) return k;
  return null;
}

async function buscarMaquinas(tipo, loc, op = null) {
  const r = await fetch(`${SB}?select=*&order=creado.desc&limit=200&tipo=eq.${encodeURIComponent(tipo)}${op ? `&operacion=eq.${op}` : ""}`, { headers: SBH });
  const lista = r.ok ? await r.json() : [];
  return lista.map((m) => ({ ...m, km: Math.round(distanciaKm(loc, m) * 1.25) })).sort((a, b) => a.km - b.km).slice(0, 3);
}

export async function responder(texto, remitente = null) {
  const t = normalizar(texto || "");
  if (!t || /^(hola|buenas|menu|ayuda|info)/.test(t)) return AYUDA;
  const tipo = TIPOS.find(([k]) => new RegExp(`(^|\\s)${k}`).test(t))?.[1];

  // --- Publicar máquina ---
  if (/(publico|publicar|ofrezco|tengo libre|alquilo|vendo)/.test(t) && tipo) {
    const operacion = /vendo/.test(t) ? "Venta" : "Alquiler";
    const k = buscarLocalidad(t);
    if (!k) return "¿En qué localidad está la máquina? Ej: _\"Publico cosechadora en Arequito, Servicios Rossi\"_";
    const loc = ORIGENES[k];
    const partes = texto.split(",").map((x) => x.trim());
    const nombre = partes[1] && !/\$|u\$s|usd|ha\b/i.test(partes[1]) ? partes[1].slice(0, 60) : null;
    const precio = partes.find((x) => /\$|u\$s|usd|\/ha|por ha/i.test(x))?.slice(0, 60) || null;
    const contacto = remitente ? String(remitente).replace(/@.*/, "") : null;
    const fila = { operacion, tipo, localidad: loc.nombre, lat: loc.lat + (Math.random() - 0.5) * 0.03, lon: loc.lon + (Math.random() - 0.5) * 0.03, nombre, precio, contacto };
    const r = await fetch(SB, { method: "POST", headers: { ...SBH, Prefer: "return=minimal" }, body: JSON.stringify(fila) });
    if (!r.ok) return "No pude publicarla ahora. Probá de nuevo en un minuto.";
    return `✅ *Publicada${operacion === "Venta" ? " en venta" : ""}:* ${tipo} en ${loc.nombre}${nombre ? ` · ${nombre}` : ""}${precio ? ` · ${precio}` : ""}.\nYa la ven los productores de la zona en Cosecha Ruta.${contacto ? " Te van a escribir a este número." : ""}`;
  }

  // --- Buscar máquina ---
  if (/(busco|necesito|hay|alquilar|precis|compro|comprar)/.test(t) && tipo && !PIEZAS.some(([p]) => t.includes(p))) {
    const k = buscarLocalidad(t);
    if (!k) return `¿Cerca de qué localidad buscás ${tipo.toLowerCase()}? Ej: _\"Busco ${tipo.toLowerCase()} cerca de Firmat\"_`;
    const loc = ORIGENES[k];
    const lista = await buscarMaquinas(tipo, loc, /(compro|comprar)/.test(t) ? "Venta" : null);
    if (!lista.length) return `Todavía no hay ${tipo.toLowerCase()}s publicadas cerca de ${loc.nombre}. Te aviso apenas alguien publique una.`;
    return `🚜 *${tipo}s cerca de ${loc.nombre}:*\n\n` + lista.map((m, i) =>
      `${i + 1}. *${m.nombre || m.tipo}*${m.es_demo ? " (ejemplo)" : ""} · ${m.localidad}, a ${m.km} km${m.precio ? ` · ${m.precio}` : ""}${m.detalle ? `\n   ${m.detalle}` : ""}${m.contacto ? `\n   wa.me/${String(m.contacto).replace(/\D/g, "")}` : ""}`).join("\n\n");
  }

  // --- Repuesto por dron ---
  const pieza = PIEZAS.find(([p]) => t.includes(p));
  if (pieza || /(repuesto|dron)/.test(t)) {
    const kLote = buscarLocalidad(t);
    const desde = t.match(/desde (.+)$/)?.[1];
    const kHub = desde ? buscarLocalidad(desde, kLote) : null;
    if (!kLote) return "¿En qué localidad está el lote? Ej: _\"Necesito una correa en Casilda desde Rosario\"_";
    const lote = ORIGENES[kLote], hub = kHub ? ORIGENES[kHub] : ROSARIO;
    const km = distanciaKm(hub, lote), kg = pieza ? pieza[1] : 1;
    const minDron = Math.round((km / 101) * 60 + 4), minAuto = Math.round(((km * 1.3) / 60) * 60 + 25);
    if (kg > 1.75) return `La pieza (~${kg} kg) supera los 1,75 kg que lleva un dron tipo Zipline. Va por camioneta: ~${minAuto} min desde ${hub.nombre}.`;
    if (km > 80) return `${lote.nombre} queda a ${Math.round(km)} km de ${hub.nombre}, fuera del radio del dron (80 km). Va por camioneta: ~${minAuto} min.`;
    return `🚁 *Repuesto por dron:* ${pieza ? pieza[0] : "repuesto"} desde ${hub.nombre} a tu lote en ${lote.nombre}.\n\n• Dron: *~${minDron} min* (${Math.round(km)} km en línea recta)\n• Camioneta: ~${minAuto} min\n\nLa cosechadora vuelve a trabajar *${minAuto - minDron} min antes*.`;
  }

  // --- Llegar al puerto (por defecto) ---
  const p = interpretar(texto);
  if (p.origen) return textoWhatsApp(await recomendar(p));
  return AYUDA;
}
