// Ventanas aptas para pulverizar en las próximas 48 h, con pronóstico horario real de Open-Meteo.
// Criterios (orientativos, buenas prácticas de aplicación):
//  - viento 3 a 12 km/h (debajo de 3: riesgo de inversión térmica; arriba de 12: deriva)
//  - ráfagas < 20 km/h, sin lluvia en la hora ni en las 2 siguientes
//  - Delta T entre 2 y 8 °C (humedad/temperatura que no evaporan la gota)
function bulboHumedo(T, HR) { // Stull (2011)
  return T * Math.atan(0.151977 * Math.sqrt(HR + 8.313659)) + Math.atan(T + HR) - Math.atan(HR - 1.676331)
    + 0.00391838 * Math.pow(HR, 1.5) * Math.atan(0.023101 * HR) - 4.686035;
}
export async function ventanasPulverizacion(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_gusts_10m` +
    `&forecast_days=3&timezone=America%2FArgentina%2FBuenos_Aires`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Open-Meteo ${r.status}`);
  const h = (await r.json()).hourly;
  const ahora = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 13); // hora local AR
  const inicio = Math.max(0, h.time.findIndex((t) => t.slice(0, 13) >= ahora));
  const horas = [];
  for (let i = inicio; i < Math.min(h.time.length, inicio + 48); i++) {
    const T = h.temperature_2m[i], HR = h.relative_humidity_2m[i];
    const v = h.wind_speed_10m[i], raf = h.wind_gusts_10m[i];
    const lluvia = (h.precipitation[i] || 0) + (h.precipitation[i + 1] || 0) + (h.precipitation[i + 2] || 0);
    const dT = +(T - bulboHumedo(T, HR)).toFixed(1);
    let motivo = null;
    const hl = parseInt(h.time[i].slice(11, 13), 10);
    if (hl < 6 || hl > 20) motivo = "de noche";
    else if (lluvia > 0.2) motivo = "lluvia";
    else if (v > 12) motivo = "viento fuerte";
    else if (raf > 20) motivo = "ráfagas";
    else if (v < 3) motivo = "viento muy bajo";
    else if (dT > 8) motivo = "aire muy seco";
    else if (dT < 2) motivo = "mucha humedad";
    horas.push({ hora: h.time[i], viento: Math.round(v), rafagas: Math.round(raf), temp: Math.round(T), hr: Math.round(HR), deltaT: dT, apta: !motivo, motivo });
  }
  // Agrupar horas aptas consecutivas en ventanas
  const ventanas = [];
  let act = null;
  for (const x of horas) {
    if (x.apta) { if (!act) act = { desde: x.hora, hasta: x.hora, horas: 0 }; act.hasta = x.hora; act.horas++; }
    else if (act) { ventanas.push(act); act = null; }
  }
  if (act) ventanas.push(act);
  ventanas.sort((a, b) => b.horas - a.horas || a.desde.localeCompare(b.desde));
  return { horas, ventanas, mejor: ventanas[0] || null };
}
