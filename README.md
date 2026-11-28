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
