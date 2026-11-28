import { interpretar } from "../lib/parse.js";
import { recomendar, textoWhatsApp } from "../lib/motor.js";
const msgs = ["Tengo 3 camiones de soja en Casilda para Timbúes", "2 camiones de trigo desde Marcos Juarez a Puerto General San Martin", "hola"];
for (const m of msgs) {
  const p = interpretar(m);
  console.log(m, "=>", p.origen?.nombre, p.destino?.nombre, p.camiones, p.grano);
  if (p.origen) {
    try { console.log(textoWhatsApp(await recomendar(p)), "\n---"); }
    catch (e) { console.log("ERROR clima:", e.message); }
  }
}
