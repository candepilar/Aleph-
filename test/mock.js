// Simula Open-Meteo para probar sin internet: escenario "llovió fuerte ayer"
const escenario = process.argv[2] || "lluvia";
globalThis.fetch = async () => ({ ok: true, json: async () => {
  const t = ["2026-11-25","2026-11-26","2026-11-27","2026-11-28","2026-11-29","2026-11-30","2026-12-01"];
  const mm = escenario === "seco" ? [0,0,0,0,0,1,0] : [2,5,32,0,0,0,8];
  return { daily: { time: t, precipitation_sum: mm, precipitation_probability_max: [0,0,0,10,5,10,60] } };
}});
const { interpretar } = await import("../lib/parse.js");
const { recomendar, textoWhatsApp } = await import("../lib/motor.js");
console.log(textoWhatsApp(await recomendar(interpretar("Tengo 3 camiones de soja en Casilda para Timbúes"))));
