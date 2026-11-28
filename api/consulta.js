// GET /api/consulta?mensaje=Tengo 3 camiones de soja en Casilda para Timbues
import { interpretar } from "../lib/parse.js";
import { recomendar, textoWhatsApp } from "../lib/motor.js";

export default async function handler(req, res) {
  try {
    const mensaje = (req.query.mensaje || "").toString();
    const p = interpretar(mensaje);
    if (!p.origen) {
      return res.status(400).json({ error: "No encontré la localidad de origen en el mensaje." });
    }
    const r = await recomendar({ ...p, simular: req.query.simular || null });
    res.status(200).json({ ...r, texto: textoWhatsApp(r) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
