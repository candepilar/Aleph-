import { pizarraHoy, TARIFA_FETRA } from "../lib/pizarra.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate");
  res.status(200).json({ ...(await pizarraHoy()), flete: TARIFA_FETRA });
}
