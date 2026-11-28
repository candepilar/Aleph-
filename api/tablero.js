// GET /api/tablero?origen=Casilda&destino=Timbues&camiones=3&grano=soja&cupo=manana%206%20a%208
import { interpretar } from "../lib/parse.js";
import { recomendar } from "../lib/motor.js";
import { ventanasPulverizacion } from "../lib/ventanas.js";
import { ultimaTormenta } from "../lib/historial.js";

export default async function handler(req, res) {
  try {
    const q = req.query;
    const texto = `${q.camiones || 1} camiones de ${q.grano || "soja"} en ${q.origen || ""} para ${q.destino || "Timbues"}`;
    const p = interpretar(texto);
    if (q.desde !== undefined && q.desde !== "") {
      const desde = Math.min(23, Math.max(0, parseInt(q.desde, 10)));
      p.cupo = { dia: Math.min(2, Math.max(0, parseInt(q.dia || "1", 10))), desde, hasta: (desde + 2) % 24 };
    }
    if (!p.origen) return res.status(400).json({ error: "Localidad de origen no reconocida" });
    const [r, ventanas, tormenta] = await Promise.all([
      recomendar(p),
      ventanasPulverizacion(p.origen.lat, p.origen.lon).catch(() => null),
      ultimaTormenta(p.origen.lat, p.origen.lon).catch(() => null),
    ]);
    res.setHeader("Cache-Control", "s-maxage=600, stale-while-revalidate");
    res.status(200).json({ ...r, ventanas, tormenta });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
