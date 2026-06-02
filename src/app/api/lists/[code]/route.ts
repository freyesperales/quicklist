import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getItems,
  getList,
  maybeCleanupExpired,
  updateListName,
} from "@/lib/db";
import { isValidCode } from "@/lib/codes";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ code: string }> }
) {
  maybeCleanupExpired();
  const { code: raw } = await ctx.params;
  const code = raw.toUpperCase();
  if (!isValidCode(code)) {
    return NextResponse.json({ error: "Invalid code" }, { status: 400 });
  }
  const list = getList(code);
  if (!list || list.expiresAt < Date.now()) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const items = getItems(code);
  return NextResponse.json({ list, items });
}

const PatchBody = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ code: string }> }
) {
  const { code: raw } = await ctx.params;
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
  const parsed = PatchBody.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  if (!updateListName(code, parsed.data.name)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
