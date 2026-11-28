// Diagnóstico: ¿están las variables de Green API y la instancia autorizada? (no expone el token)
export default async function handler(req, res) {
  const { GREEN_API_URL, GREEN_ID_INSTANCE, GREEN_API_TOKEN } = process.env;
  const vars = { GREEN_API_URL: !!GREEN_API_URL, GREEN_ID_INSTANCE: !!GREEN_ID_INSTANCE, GREEN_API_TOKEN: !!GREEN_API_TOKEN };
  if (!GREEN_API_URL || !GREEN_ID_INSTANCE || !GREEN_API_TOKEN) return res.status(200).json({ ok: false, vars, motivo: "Faltan variables en Vercel o falta el Redeploy" });
  try {
    const base = `${GREEN_API_URL.replace(/\/$/, "")}/waInstance${GREEN_ID_INSTANCE}`;
    const [e, s] = await Promise.all([
      fetch(`${base}/getStateInstance/${GREEN_API_TOKEN}`).then((r) => r.json()).catch(() => null),
      fetch(`${base}/getSettings/${GREEN_API_TOKEN}`).then((r) => r.json()).catch(() => null),
    ]);
    res.status(200).json({ ok: e?.stateInstance === "authorized", vars, estado: e?.stateInstance ?? null,
      webhookUrl: s?.webhookUrl ?? null, incomingWebhook: s?.incomingWebhook ?? null });
  } catch (err) { res.status(200).json({ ok: false, vars, motivo: err.message }); }
}
