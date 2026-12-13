import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { aiEnabled, computeRecommendation, isComplete, mergeDraft, runAssistantTurn } from "@/lib/assistant";
import { clientIp, rateLimit, readJson, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";
export const maxDuration = 60;

const bodySchema = z.object({
  locale: z.enum(["es", "en"]),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(1200) }))
    .min(1)
    .max(40),
  draft: z.record(z.string(), z.unknown()).default({}),
});

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!aiEnabled()) return NextResponse.json({ mode: "guided" });

  if (!rateLimit(`ai:${clientIp(req) ?? "unknown"}`, 40, 10 * 60_000)) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await readJson(req, 64 * 1024));
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (body.messages[body.messages.length - 1].role !== "user") {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  // El primer mensaje debe ser del usuario para la API; el saludo inicial es solo visual.
  const msgs = body.messages.slice(body.messages.findIndex((m) => m.role === "user")).slice(-30);
  const draft = mergeDraft({}, body.draft);

  try {
    const turn = await runAssistantTurn(body.locale, msgs, draft);
    return NextResponse.json({ mode: "ai", ...turn });
  } catch (err) {
    console.error("assistant_error", err instanceof Error ? err.message : err);
    return NextResponse.json(
      {
        mode: "guided",
        error: "ai_unavailable",
        draft,
        complete: isComplete(draft),
        recommendation: computeRecommendation(draft, body.locale),
      },
      { status: 200 },
    );
  }
}

/** Permite a la interfaz saber si la IA está activa o si debe usar el modo guiado. */
export async function GET() {
  return NextResponse.json({ mode: aiEnabled() ? "ai" : "guided" });
}
