import { ventanasPulverizacion } from "../lib/ventanas.js";
export default async function handler(req, res) {
  try {
    const lat = parseFloat(req.query.lat), lon = parseFloat(req.query.lon);
    if (!isFinite(lat) || !isFinite(lon)) return res.status(400).json({ error: "Faltan lat y lon" });
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate");
    res.status(200).json(await ventanasPulverizacion(lat, lon));
  } catch (e) { res.status(500).json({ error: e.message }); }
}
