// Demo web del WhatsApp: GET /api/mensaje?texto=...
import { responder } from "../lib/bot.js";
export default async function handler(req, res) {
  try { res.status(200).json({ respuesta: await responder(String(req.query.texto || ""), null) }); }
  catch (e) { res.status(500).json({ respuesta: "Uy, algo falló. Probá de nuevo." }); }
}
