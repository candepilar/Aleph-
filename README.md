# Cosecha Ruta

Asistente por WhatsApp para el productor y el transportista: **¿cuándo mando el camión al puerto?**

Cruza la lluvia real en el origen (Open-Meteo) con una estimación de espera en las terminales del Gran Rosario y recomienda a qué hora salir.

## Endpoints
- `GET /api/consulta?mensaje=Tengo 3 camiones de soja en Casilda para Timbúes` → JSON + texto de respuesta
- `POST /api/whatsapp` → webhook de Green API (`incomingMessageReceived`)

## Variables de entorno (Vercel)
`GREEN_API_URL`, `GREEN_ID_INSTANCE`, `GREEN_API_TOKEN`

## Datos
- Lluvia: Open-Meteo (real).
- Espera en terminal: **estimación simulada** (curva por hora + temporada). Hecho durante el Aleph Hackathon Rosario, 28/11/2026.

## API pública (para integrar con Andrómeda Core u otro front)
Todas aceptan llamadas desde cualquier dominio (CORS abierto).

| Endpoint | Qué devuelve |
|---|---|
| `GET /api/tablero?origen=Casilda&destino=Timbues&camiones=3&grano=soja&dia=1&desde=6` | Todo junto: camino, lluvia, cupo y riesgo, camiones BCR, pizarra, flete, ventanas de pulverización, última tormenta real |
| `GET /api/mensaje?texto=...` | Respuesta del asistente de WhatsApp (cupo, maquinaria, dron) |
| `GET /api/camiones` | Camiones en playas del Gran Rosario (BCR) |
| `GET /api/pizarra` | Precios de pizarra Rosario (BCR) + tarifa Fetra |
| `GET /api/ventanas?lat=-33.04&lon=-61.17` | Ventanas para pulverizar, hora por hora |
| `POST /api/whatsapp` | Webhook de Green API |
