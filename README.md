# CHECK – Plataforma web de alquiler de vehículos en Florida

> **Your trip begins with a CHECK.**

Sitio comercial bilingüe (ES/EN) para CHECK, publicado en **https://checkflorida.online** (Vercel, se publica solo al fusionar en `main`): flota, entrega coordinada en aeropuertos (MCO, MIA, FLL), cotizador que prepara un mensaje de WhatsApp, asistente virtual con IA, mapa, FAQ y SEO local para Orlando, Miami y Fort Lauderdale.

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
| `ADMIN_TOKEN` | Contraseña (≥ 32 caracteres) del panel `/admin` y de `GET /api/admin/leads`. **Vacía = no se guardan solicitudes y el panel no existe** (responde 404). Hoy está vacía en producción. |
| `BLOB_READ_WRITE_TOKEN` | Lo crea Vercel al conectar un almacén **Vercel Blob** al proyecto. Si existe, las solicitudes se guardan ahí. |
| `KV_REST_API_URL` / `KV_REST_API_TOKEN` (o `UPSTASH_REDIS_REST_URL` / `_TOKEN`) | Alternativa a Blob: **Upstash Redis**. |
| `DATABASE_PATH` | Solo en local: archivo SQLite de solicitudes. Por defecto `./data/check.db`. |
| `NEXT_PUBLIC_SITE_URL` | Dominio público (canonical, sitemap, hreflang). Si falta, se usa el dominio de producción de Vercel. |

---

## 2. Qué debe completar CHECK (contenido pendiente)

Todo se edita en archivos de `/content`, **sin tocar código**:

| Pendiente | Dónde |
|---|---|
| **Logo oficial**: copiar el archivo original a `public/brand/` (p. ej. `logo.png`, ideal SVG o PNG con fondo transparente) y actualizar `brand.logo`, `logoWidth`, `logoHeight`. **Hecho**: logo oficial instalado (`logo-original.jpg` sin cambios + `logo.png` con fondo transparente). Pendiente opcional: versión SVG o de mayor resolución. | `content/site.json` |
| ~~Capacidades de pasajeros y maletas~~ **Hecho** (Midsize 4/3, SUV 5/3, SUV Full Size 6/4, Minivan 8/6, Maxivan 15/8). | `content/vehicles.json` |
| ~~Fotos de la flota~~ **Hecho** (`public/images/fleet/`). Pendiente opcional: fotos propias del hero y de aeropuertos. | `content/site.json → images` |
| **Redes sociales** (las vacías no se muestran). | `content/site.json → social` |
| **Seguros, depósito, requisitos, cancelación, métodos de pago** (hoy `answer: null` → se remite al asesor por WhatsApp). | `content/faq.json` |

Agregar / ocultar / reordenar una categoría: editar `content/vehicles.json` (`active`, `order`). El cotizador, la IA, la flota y el SEO se actualizan solos.

---

## 3. Arquitectura

```
Navegador ──► Next.js (App Router, React, Tailwind)
               ├─ Páginas estáticas: /es, /en, /{es|en}/car-rental/{orlando|miami|fort-lauderdale}
               ├─ /api/leads         POST  registra solicitudes (validación Zod, honeypot, límite por IP, mismo origen)
               ├─ /api/assistant     POST  asistente IA (Claude, servidor) · GET modo ai|guided
               ├─ /admin             panel de solicitudes (solo si hay ADMIN_TOKEN)
               └─ /api/admin/*       login, lista, cambio de estado y exportación CSV (sesión o Bearer ADMIN_TOKEN)
                        │
                        ├─ lib/db.ts ── interfaz LeadStore: Vercel Blob · Upstash Redis · SQLite (solo local)
                        └─ lib/assistant.ts ── Anthropic SDK (clave solo en servidor)
WhatsApp: enlace wa.me/13218886390?text=... (el cliente revisa y presiona Enviar)
Google Maps: iframe embebido sin clave + enlaces de indicaciones
```

| Pieza | Tecnología | Por qué |
|---|---|---|
| Frontend | Next.js 16 + React 19 + TypeScript | SEO con HTML pre-renderizado, rutas por idioma, rendimiento móvil. |
| Estilos | Tailwind CSS 4 | Paleta del logo centralizada en `app/globals.css` (`--color-brand-*`, `--color-lime-*`). |
| Validación | Zod (compartido cliente/servidor) | Mismas reglas en el formulario y en la API; nada llega sin validar. |
| Solicitudes | Vercel Blob o Upstash Redis (en Vercel); SQLite (`node:sqlite`) en local | Detrás de la interfaz `LeadStore`; se elige sola según las variables de entorno. |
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

### Panel de solicitudes (`/admin`) — apagado hoy
El código existe y funciona, pero está **apagado** porque `ADMIN_TOKEN` está vacío en producción. Mientras siga así:
- `/admin` responde 404 y `POST /api/leads` contesta `stored: false` sin guardar nada.
- El cotizador y el asistente funcionan igual: el cliente sigue a WhatsApp.

Para encenderlo, ver **Publicar en Vercel** más abajo. Archivos que forman el panel: `app/admin/`, `app/api/admin/` (login, logout, leads, leads/[id], leads/export), `components/admin/`, `lib/admin-auth.ts` y la parte de almacenamiento de `lib/db.ts` (más `app/api/leads/route.ts`, que registra cada solicitud).

---

## 4. Publicar en Vercel

El proyecto `check-web` está conectado a GitHub (`alekchondo/check-web`):
- Cada cambio fusionado en `main` se publica solo en **checkflorida.online**.
- Cada rama o pull request genera una **versión de prueba** (protegida por Vercel) para revisarla antes de publicar.

Para encender el panel de solicitudes:
1. En Vercel → proyecto → *Storage*, conectar un almacén **Blob** (crea `BLOB_READ_WRITE_TOKEN`) o **Upstash Redis**.
2. En *Settings → Environment Variables*, crear `ADMIN_TOKEN` con un valor aleatorio de 32 caracteres o más.
3. Volver a publicar. El panel queda en `https://checkflorida.online/admin` y se entra con ese `ADMIN_TOKEN`.

El límite de peticiones por IP es en memoria (por instancia); con mucho tráfico conviene moverlo a Redis.

---

## 5. Estructura

```
app/[locale]/page.tsx                 Portada
app/[locale]/car-rental/[city]/       Páginas SEO por ciudad
app/[locale]/not-found.tsx            Página 404 en el idioma de la ruta
app/admin/, app/api/admin/            Panel de solicitudes (apagado sin ADMIN_TOKEN)
app/api/{leads,assistant}             APIs
components/                           Header, secciones, cotizador, asistente, shell
content/                              site.json, vehicles.json, faq.json  ← editar aquí
lib/quote.ts                          Validación + mensaje de WhatsApp
lib/recommend.ts                      Recomendación determinista
lib/assistant.ts, lib/guardrails.ts   IA y bloqueos comerciales
lib/seo.ts, lib/i18n.ts               Textos SEO por ciudad y traducciones
tests/                                Pruebas automáticas
```
