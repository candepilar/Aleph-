// Webhook de Green API. Configurar en la consola de Green API:
//   Webhook URL: https://<tu-app>.vercel.app/api/whatsapp
//   Activar "incomingMessageReceived"
// Variables de entorno en Vercel: GREEN_API_URL (ej. https://7103.api.greenapi.com),
//   GREEN_ID_INSTANCE, GREEN_API_TOKEN
import { interpretar } from "../lib/parse.js";
import { recomendar, textoWhatsApp } from "../lib/motor.js";

const AYUDA =
  "Hola 👋 Soy el asistente de cosecha.\n\n" +
  "Decime desde dónde salen y a qué terminal van, por ejemplo:\n" +
  "_\"Tengo 3 camiones de soja en Casilda para Timbúes\"_\n\n" +
  "Te digo si el camino está transitable y a qué hora conviene salir.";

async function enviar(chatId, message) {
  const { GREEN_API_URL, GREEN_ID_INSTANCE, GREEN_API_TOKEN } = process.env;
  const url = `${GREEN_API_URL}/waInstance${GREEN_ID_INSTANCE}/sendMessage/${GREEN_API_TOKEN}`;
  await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chatId, message }),
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(200).send("ok");
  const b = req.body || {};
  if (b.typeWebhook !== "incomingMessageReceived") return res.status(200).send("ignored");

  const chatId = b.senderData?.chatId;
  const md = b.messageData || {};
  const texto =
    md.textMessageData?.textMessage ||
    md.extendedTextMessageData?.text ||
    "";
  if (!chatId || chatId.endsWith("@g.us")) return res.status(200).send("ignored"); // no responder en grupos

  try {
    const p = interpretar(texto);
    if (!p.origen) {
      await enviar(chatId, AYUDA);
    } else {
      const r = await recomendar(p);
      await enviar(chatId, textoWhatsApp(r));
    }
  } catch (e) {
    await enviar(chatId, "Uy, no pude consultar el clima ahora. Probá de nuevo en un minuto.");
  }
  res.status(200).send("ok");
}
