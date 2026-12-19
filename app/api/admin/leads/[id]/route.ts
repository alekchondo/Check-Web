import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getLeadStore, LEAD_STATUSES } from "@/lib/db";
import { isAdminRequest } from "@/lib/admin-auth";
import { readJson, sameOrigin } from "@/lib/security";

export const runtime = "nodejs";

const patchSchema = z.object({
  status: z.enum(LEAD_STATUSES).optional(),
  notes: z
    .string()
    .max(2000)
    .transform((s) => s.replace(/\u0000/g, "").trim())
    .nullable()
    .optional(),
});

/** Actualiza el estado o las notas internas de una solicitud. */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  if (!isAdminRequest(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  let patch: z.infer<typeof patchSchema>;
  try {
    patch = patchSchema.parse(await readJson(req, 8192));
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const rec = await getLeadStore().update(id, { status: patch.status, notes: patch.notes === "" ? null : patch.notes });
  if (!rec) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(rec);
}
