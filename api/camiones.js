import { camionesHoy } from "../lib/bcr.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate");
  res.status(200).json(await camionesHoy());
}
