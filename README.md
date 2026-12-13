# CHECK – Plataforma web de alquiler de vehículos en Florida

> **Your trip begins with a CHECK.**

Sitio comercial bilingüe (ES/EN) para CHECK: flota, entrega coordinada en aeropuertos (MCO, MIA, FLL), cotizador que prepara un mensaje de WhatsApp, asistente virtual con IA, mapa, FAQ y SEO local para Orlando, Miami y Fort Lauderdale.

**Regla central:** la web **nunca** calcula ni muestra precios, no confirma disponibilidad y no garantiza reservas. Toda cotización la confirma un asesor real por WhatsApp.

---

## 1. Puesta en marcha

Requisitos: Node.js 22.13 o superior.

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Abre http://localhost:3000 (redirige a `/es` o `/en` según el idioma del navegador).

Producción:

```bash
npm run build && npm start
```

Pruebas de lógica (mensaje de WhatsApp, validaciones, recomendación, bloqueo de precios en la IA):

```bash
npm test
```

### Variables de entorno (`.env.local`, nunca se suben al repositorio)

| Variable | Uso |
|---|---|
| `ANTHROPIC_API_KEY` | Activa el asistente con IA (Claude). **Solo se usa en el servidor**. Si está vacía, el asistente funciona en *modo guiado* (preguntas paso a paso, sin IA). |
| `CLAUDE_MODEL` | Opcional. Por defecto `claude-opus-5-5`. |
| `ADMIN_TOKEN` | Token (≥ 32 caracteres) para consultar solicitudes en `GET /api/admin/leads`. Vacío = endpoint deshabilitado. |
| `DATABASE_PATH` | Ruta del archivo SQLite de solicitudes. Por defecto `./data/check.db`. |
| `NEXT_PUBLIC_SITE_URL` | Dominio público (canonical, sitemap, hreflang). |

---

## 2. Qué debe completar CHECK (contenido pendiente)

Todo se edita en archivos de `/content`, **sin tocar código**:

| Pendiente | Dónde |
|---|---|
| **Logo oficial**: copiar el archivo original a `public/brand/` (p. ej. `logo.png`, ideal SVG o PNG con fondo transparente) y actualizar `brand.logo`, `logoWidth`, `logoHeight`. **Hecho**: logo oficial instalado (`logo-original.jpg` sin cambios + `logo.png` con fondo transparente). Pendiente opcional: versión SVG o de mayor resolución. | `content/site.json` |
| **Capacidades de pasajeros y maletas** de cada categoría (hoy `null` → la web muestra "Consultar*" y la IA no recomienda por tamaño). | `content/vehicles.json` |
| **Fotografías reales** de cada categoría, del hero y de la sección de aeropuertos (hoy son ilustraciones provisionales). | `public/images/...` + rutas en `vehicles.json` / `site.json` |
| **Redes sociales** (las vacías no se muestran). | `content/site.json → social` |
| **Seguros, depósito, requisitos, cancelación, métodos de pago** (hoy `answer: null` → se remite al asesor por WhatsApp). | `content/faq.json` |
| Dominio definitivo. | `NEXT_PUBLIC_SITE_URL` |

Agregar / ocultar / reordenar una categoría: editar `content/vehicles.json` (`active`, `order`). El cotizador, la IA, la flota y el SEO se actualizan solos.

---

## 3. Arquitectura

```
Navegador ──► Next.js (App Router, React, Tailwind)
               ├─ Páginas estáticas: /es, /en, /{es|en}/car-rental/{orlando|miami|fort-lauderdale}
               ├─ /api/leads         POST  registra solicitudes (validación Zod, honeypot, límite por IP, mismo origen)
               ├─ /api/assistant     POST  asistente IA (Claude, servidor) · GET modo ai|guided
               └─ /api/admin/leads   GET   consulta de solicitudes (Bearer ADMIN_TOKEN)
                        │
                        ├─ lib/db.ts ── SQLite (node:sqlite) → interfaz LeadStore, sustituible por PostgreSQL
                        └─ lib/assistant.ts ── Anthropic SDK (clave solo en servidor)
WhatsApp: enlace wa.me/13218886390?text=... (el cliente revisa y presiona Enviar)
Google Maps: iframe embebido sin clave + enlaces de indicaciones
```

| Pieza | Tecnología | Por qué |
|---|---|---|
| Frontend | Next.js 16 + React 19 + TypeScript | SEO con HTML pre-renderizado, rutas por idioma, rendimiento móvil. |
| Estilos | Tailwind CSS 4 | Paleta del logo centralizada en `app/globals.css` (`--color-brand-*`, `--color-lime-*`). |
| Validación | Zod (compartido cliente/servidor) | Mismas reglas en el formulario y en la API; nada llega sin validar. |
| Base de datos | SQLite embebido (`node:sqlite`) | Cero configuración; detrás de la interfaz `LeadStore` para migrar a PostgreSQL (Neon/Supabase) cuando haya varios servidores. |
| IA | Claude (Anthropic SDK) con salida estructurada | La IA conversa y extrae datos; **la recomendación la calcula código determinista** (`lib/recommend.ts`) con las capacidades oficiales. |
| Mapas | Google Maps embed | No requiere clave API expuesta. |
| WhatsApp | Enlaces `wa.me` | Canal principal; sin API de pago. |

### Seguridad
- Claves solo en variables de entorno del servidor; el navegador nunca ve `ANTHROPIC_API_KEY` ni `ADMIN_TOKEN`.
- APIs: comprobación de mismo origen, límite de tamaño, límite de peticiones por IP, honeypot y tiempo mínimo de llenado contra bots, validación estricta, consultas SQL parametrizadas, IP guardada solo como hash.
- Cabeceras: CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS, `Referrer-Policy`, `Permissions-Policy`.
- Admin: token comparado en tiempo constante; endpoint deshabilitado si no hay token.

### Garantías de las reglas comerciales
1. No existe ningún código de precios.
2. La IA recibe en su instrucción de sistema las reglas (sin precios, sin disponibilidad, sin reservas, sin inventar capacidades, oficinas o políticas) **y además** cada respuesta pasa por `lib/guardrails.ts`, que bloquea montos y garantías antes de mostrarse.
3. Capacidades `null` → nadie (web ni IA) muestra cifras.
4. El mensaje de WhatsApp solo incluye campos que el visitante completó.
5. La interfaz dice explícitamente que el mensaje **no se envía solo**: hay que presionar Enviar en WhatsApp.
6. Si la IA falla o no hay clave, el asistente pasa al modo guiado (sigue funcionando).

### Panel administrativo (siguiente fase)
Ya preparado:
- `lib/content.ts` es la única puerta de acceso al contenido: reemplazarla por consultas a base de datos habilita administrar categorías, fotos, capacidades, descripciones, FAQ, contacto y promociones (`site.json → promotions`).
- Las solicitudes se registran con estado (`new`, `contacted`, `quoted`, `booked`, `closed`) y se consultan en `GET /api/admin/leads?limit=50&offset=0` con `Authorization: Bearer <ADMIN_TOKEN>`.
- Recomendado para el panel: autenticación con proveedor (Auth.js/Clerk), PostgreSQL y almacenamiento de imágenes (S3/R2/Cloudinary).

### Despliegue recomendado
- **Servidor Node único** (VPS, Railway, Render, Fly.io) con disco persistente → SQLite funciona tal cual.
- **Vercel / serverless** → el disco no es persistente: implementar `LeadStore` sobre PostgreSQL antes de publicar (las solicitudes por WhatsApp funcionan igual; solo cambia dónde se registran).
- El límite de peticiones es en memoria (por instancia); con varias instancias usar Redis/Upstash.

---

## 4. Estructura

```
app/[locale]/page.tsx                 Portada
app/[locale]/car-rental/[city]/       Páginas SEO por ciudad
app/api/{leads,assistant,admin/leads} APIs
components/                           Header, secciones, cotizador, asistente, shell
content/                              site.json, vehicles.json, faq.json  ← editar aquí
lib/quote.ts                          Validación + mensaje de WhatsApp
lib/recommend.ts                      Recomendación determinista
lib/assistant.ts, lib/guardrails.ts   IA y bloqueos comerciales
lib/seo.ts, lib/i18n.ts               Textos SEO por ciudad y traducciones
tests/                                Pruebas automáticas
```
