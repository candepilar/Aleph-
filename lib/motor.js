import { lluvia } from "./clima.js";
import { distanciaKm } from "./lugares.js";
import { camionesHoy } from "./bcr.js";
import { pizarraHoy, fleteEstimado, TARIFA_FETRA } from "./pizarra.js";

// ---------- Camino de tierra (sale de la lluvia real en el origen) ----------
// Heurística simple y explicable: lluvia ponderada de los últimos días.
export function estadoCamino(clima) {
  const [d3, d2, d1] = clima.pasado.map((p) => p.mm); // hace 3, 2 y 1 día
  const carga = clima.hoy.mm + d1 + 0.6 * d2 + 0.3 * d3;
  let estado, emoji;
  if (carga < 8) { estado = "transitable"; emoji = "🟢"; }
  else if (carga < 25) { estado = "con precaución"; emoji = "🟡"; }
  else { estado = "intransitable"; emoji = "🔴"; }
  // Días estimados hasta que se seque, si no vuelve a llover
  const diasSecado = carga < 8 ? 0 : Math.ceil((carga - 8) / 12);
  return { estado, emoji, mmRecientes: Math.round(carga), diasSecado };
}

// ---------- Espera en la terminal (ESTIMACIÓN SIMULADA) ----------
// Curva por hora de llegada + factor de temporada. Reemplazable por datos reales.
const CURVA_HORA = [1.5, 1.5, 1.5, 1.5, 1.5, 2, 2, 2.5, 6, 6, 6, 6, 6, 5.5, 5, 5, 5, 4.5, 4, 3, 3, 2.5, 2, 2];
function factorTemporada(mes) {
  if (mes >= 3 && mes <= 5) return 1.3; // abril-junio: cosecha gruesa
  if (mes === 10 || mes === 11) return 0.75; // nov-dic: cosecha fina
  return 0.6;
}
export function esperaEstimada(fechaLlegadaLocal, lluviaAyer, factorPuerto = 1) {
  const h = fechaLlegadaLocal.getUTCHours();
  let horas = CURVA_HORA[h] * factorTemporada(fechaLlegadaLocal.getUTCMonth());
  // Después de una lluvia, todos salen juntos cuando se seca: más fila.
  if (lluviaAyer > 10) horas *= 1.4;
  horas *= factorPuerto;
  return Math.round(horas * 2) / 2;
}

// Hora local Argentina (UTC-3) representada en un Date "corrido"
function ahoraLocal() {
  return new Date(Date.now() - 3 * 3600 * 1000);
}
function hhmm(d) {
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}
function diaTexto(d, base) {
  const dif = Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) -
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate())) / 86400000);
  return dif === 0 ? "hoy" : dif === 1 ? "mañana" : `el ${["domingo","lunes","martes","miércoles","jueves","viernes","sábado"][d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

// ---------- Recomendación ----------
export async function recomendar({ origen, destino, camiones = 1, grano = null, simular = null, cupo = null }) {
  const [clima, puerto, pizarra] = await Promise.all([lluvia(origen.lat, origen.lon), camionesHoy(), pizarraHoy()]);
  // Más camiones en playas que lo normal (~4.000) => más espera
  const factorPuerto = Math.min(1.8, Math.max(0.6, puerto.total / 4000));
  if (simular === "lluvia") {
    // Escenario de demo: tormenta de 40 mm ayer (se marca como simulado)
    clima.pasado[2].mm = 40;
    clima.simulado = true;
  }
  const camino = estadoCamino(clima);

  const kmRuta = Math.round(distanciaKm(origen, destino) * 1.25);
  const horasViaje = Math.round((kmRuta / 55 + 0.5) * 2) / 2; // + tramo de tierra

  const ahora = ahoraLocal();
  ahora.setUTCMinutes(0, 0, 0);
  const lluviaAyer = clima.pasado[2].mm;

  // Probamos salir en cada hora de las próximas 48 h
  const opciones = [];
  for (let i = 1; i <= 96; i++) {
    const salida = new Date(ahora.getTime() + i * 3600 * 1000);
    const hs = salida.getUTCHours();
    if (hs < 3 || hs > 20) continue; // no salir de madrugada cerrada ni de noche
    const diaIdx = Math.round((Date.UTC(salida.getUTCFullYear(), salida.getUTCMonth(), salida.getUTCDate()) - Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate())) / 86400000);
    // El camino tiene que estar seco ese día
    const secoEseDia = camino.diasSecado <= diaIdx;
    const llueveEseDia = diaIdx > 0 && (clima.proximos[diaIdx - 1]?.mm ?? 0) > 5;
    if (!secoEseDia || llueveEseDia) continue;
    const llegada = new Date(salida.getTime() + horasViaje * 3600 * 1000);
    const espera = esperaEstimada(llegada, lluviaAyer, factorPuerto);
    opciones.push({ salida, llegada, espera, total: horasViaje + espera });
  }
  // Priorizar el primer día posible; dentro de ese día, la hora con menos espera
  const primerDia = opciones.length ? Math.min(...opciones.map((o) => o.salida.getUTCDate() + o.salida.getUTCMonth() * 40)) : null;
  const delDia = opciones.filter((o) => o.salida.getUTCDate() + o.salida.getUTCMonth() * 40 === primerDia);
  delDia.sort((a, b) => a.total - b.total || a.salida - b.salida);
  opciones.splice(0, opciones.length, ...delDia);
  const mejor = opciones[0] || null;

  // Comparación: salir ya mismo, como hace la mayoría
  const ya = new Date(ahora.getTime() + 3600 * 1000);
  const esperaYa = esperaEstimada(new Date(ya.getTime() + horasViaje * 3600 * 1000), lluviaAyer, factorPuerto);

  // ---- Con cupo STOP: calcular salida para llegar a la franja y evaluar el riesgo ----
  let planCupo = null;
  if (cupo) {
    const base = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate() + cupo.dia, cupo.desde));
    const salida = new Date(base.getTime() - (horasViaje + 0.5) * 3600 * 1000); // media hora de margen
    const diaSalida = Math.round((Date.UTC(salida.getUTCFullYear(), salida.getUTCMonth(), salida.getUTCDate()) -
      Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate())) / 86400000);
    const lluviaPrevista = diaSalida > 0 ? (clima.proximos[diaSalida - 1]?.mm ?? 0) : clima.hoy.mm;
    let riesgo = "bajo", motivo = "El camino debería estar transitable.";
    if (camino.diasSecado > diaSalida) { riesgo = "alto"; motivo = `El camino no se seca a tiempo (faltan ~${camino.diasSecado} días).`; }
    else if (lluviaPrevista > 10) { riesgo = "alto"; motivo = `Se esperan ${lluviaPrevista} mm ese día.`; }
    else if (lluviaPrevista > 3 || camino.estado === "con precaución") { riesgo = "medio"; motivo = "Puede haber barro en el tramo de tierra."; }
    const yaPaso = salida.getTime() < ahora.getTime();
    planCupo = {
      franja: `${String(cupo.desde).padStart(2, "0")}:00 a ${String(cupo.hasta).padStart(2, "0")}:00`,
      dia: diaTexto(base, ahora),
      salida: hhmm(salida),
      diaSalida: diaTexto(salida, ahora),
      riesgo, motivo, yaPaso,
    };
  }

  // ---- Plata: valor de la carga (pizarra BCR) y flete orientativo (Fetra) ----
  const g = grano === "maiz" ? "maiz" : grano === "trigo" ? "trigo" : "soja";
  const toneladas = camiones * 30;
  const precioTn = pizarra[g];
  const plata = {
    grano: g, toneladas, precioTn, fechaPrecio: pizarra.fecha,
    valorCarga: precioTn ? toneladas * precioTn : null,
    fleteTn: fleteEstimado(kmRuta), tarifa: TARIFA_FETRA,
  };

  return {
    plata,
    puerto,
    planCupo,
    origen, destino, camiones, grano, clima, camino, kmRuta, horasViaje,
    mejor: mejor && {
      dia: diaTexto(mejor.salida, ahora),
      hora: hhmm(mejor.salida),
      llegada: hhmm(mejor.llegada),
      espera: mejor.espera,
      total: mejor.total,
    },
    siSaleYa: { espera: esperaYa, total: horasViaje + esperaYa, caminoOk: camino.diasSecado === 0 },
    ahorroHoras: mejor ? Math.max(0, Math.round((horasViaje + esperaYa - mejor.total) * camiones * 2) / 2) : 0,
  };
}

// ---------- Texto para WhatsApp ----------
export function textoWhatsApp(r) {
  const carga = `${r.camiones} ${r.camiones > 1 ? "camiones" : "camión"}${r.grano ? ` de ${r.grano}` : ""}`;
  const l = [];
  l.push(`*${r.origen.nombre} → ${r.destino.nombre}*${r.destino.empresas ? ` (terminales ${r.destino.empresas})` : ""} · ${carga}`);
  l.push("");
  l.push(`${r.camino.emoji} *Camino de tierra:* ${r.camino.estado}`);
  l.push(`   Llovieron ~${r.camino.mmRecientes} mm en los últimos días.`);
  if (r.camino.diasSecado > 0) l.push(`   Se estima seco en ${r.camino.diasSecado} día${r.camino.diasSecado > 1 ? "s" : ""} si no vuelve a llover.`);
  const prox = r.clima.proximos[0];
  if (prox) l.push(`   Mañana: ${prox.mm} mm previstos (${prox.prob}% prob.).`);
  l.push("");
  l.push(`🚛 *Viaje:* ~${r.kmRuta} km, ${r.horasViaje} h`);
  const M = (v) => v >= 1e6 ? `$${(v / 1e6).toLocaleString("es-AR", { maximumFractionDigits: 1 })} millones` : `$${v.toLocaleString("es-AR")}`;
  if (r.plata?.valorCarga) l.push(`💰 *Tu carga:* ~${r.plata.toneladas} t de ${r.plata.grano === "maiz" ? "maíz" : r.plata.grano} ≈ *${M(r.plata.valorCarga)}* (pizarra BCR ${r.plata.fechaPrecio}). Flete orientativo: ~$${r.plata.fleteTn.toLocaleString("es-AR")}/t (Fetra).`);
  if (r.puerto) l.push(`🏗️ *Puertos del Gran Rosario:* ${r.puerto.total.toLocaleString("es-AR")} camiones en playas a las 7 h del ${r.puerto.fecha} (${r.puerto.varSemana >= 0 ? "+" : ""}${r.puerto.varSemana}% vs. semana anterior · BCR)`);
  if (r.planCupo) {
    const p = r.planCupo;
    const icon = p.riesgo === "alto" ? "🔴" : p.riesgo === "medio" ? "🟡" : "🟢";
    l.push("");
    l.push(`🎫 *Tu cupo:* ${p.dia}, de ${p.franja} en ${r.destino.nombre}`);
    if (p.yaPaso) {
      l.push(`   ⚠️ Para llegar tendrías que haber salido ${p.diaSalida} a las ${p.salida}. Avisá a la terminal para reprogramar.`);
    } else if (p.riesgo === "alto") {
      l.push(`⛔ *No conviene salir.* Para llegar tendrías que salir ${p.diaSalida} a las ${p.salida}, y el camión se puede quedar encajado.`);
    } else {
      l.push(`✅ *Salí ${p.diaSalida} a las ${p.salida}* del lote para llegar con margen.`);
    }
    l.push(`${icon} *Riesgo de perder el cupo:* ${p.riesgo}. ${p.motivo}`);
    if (p.riesgo === "alto") l.push(`   Hay ${r.plata?.valorCarga ? M(r.plata.valorCarga) + " de grano" : "una carga"} en juego. Te conviene pedir reprogramación ahora, así la terminal le da tu lugar a otro camión y no perdés el día.`);
    l.push("");
    l.push(r.clima.simulado ? "_⚠️ Escenario simulado: lluvia de 40 mm ayer._" : "_Lluvia: Open-Meteo._");
    return l.join("\n");
  }
  if (r.mejor) {
    l.push("");
    l.push(`✅ *Mejor salida: ${r.mejor.dia} a las ${r.mejor.hora}*`);
    l.push(`   Llegás ${r.mejor.llegada} · espera estimada en terminal: ${r.mejor.espera} h`);
    if (!r.siSaleYa.caminoOk) {
      l.push(`   ⛔ Hoy no: con el camino así, el camión se puede quedar encajado en el lote.`);
    } else if (r.ahorroHoras > 0) {
      l.push(`   Si salís ya: ${r.siSaleYa.espera} h de fila. Te ahorrás ~${r.ahorroHoras} h de camión parado.`);
    }
  } else {
    l.push("");
    l.push("⛔ *No conviene salir en los próximos 4 días.* El camino no se seca a tiempo o vuelve a llover. Te aviso cuando mejore.");
  }
  l.push("");
  l.push("🎫 ¿Ya tenés cupo en el STOP? Mandame la franja (ej. _\"cupo mañana de 6 a 8\"_) y te digo a qué hora salir y si corrés riesgo de perderlo.");
  l.push("");
  l.push(r.clima.simulado ? "_⚠️ Escenario simulado: lluvia de 40 mm ayer. Espera en terminal: estimación._" : "_Lluvia: Open-Meteo. Espera en terminal: estimación._");
  return l.join("\n");
}
