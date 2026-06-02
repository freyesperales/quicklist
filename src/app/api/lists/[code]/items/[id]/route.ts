import { NextResponse } from "next/server";
import { z } from "zod";
import { deleteItem, toggleItem, updateItemText } from "@/lib/db";
import { isValidCode } from "@/lib/codes";

const Patch = z.object({
  checked: z.boolean().optional(),
  text: z.string().trim().min(1).max(200).optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ code: string; id: string }> }
) {
  const { code: raw, id } = await ctx.params;
  const code = raw.toUpperCase();
  if (!isValidCode(code)) {
    return NextResponse.json({ error: "Invalid code" }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Patch.safeParse(body);
  if (!parsed.success || (parsed.data.checked === undefined && parsed.data.text === undefined)) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  let ok = true;
  if (parsed.data.checked !== undefined) {
    ok = toggleItem(code, id, parsed.data.checked) && ok;
  }
  if (parsed.data.text !== undefined) {
    ok = updateItemText(code, id, parsed.data.text) && ok;
  }
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ code: string; id: string }> }
) {
  const { code: raw, id } = await ctx.params;
  const code = raw.toUpperCase();
  if (!isValidCode(code)) {
    return NextResponse.json({ error: "Invalid code" }, { status: 400 });
  }
  if (!deleteItem(code, id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
