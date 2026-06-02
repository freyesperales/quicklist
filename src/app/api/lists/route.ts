import { NextResponse } from "next/server";
import { z } from "zod";
import { codeExists, createList } from "@/lib/db";
import { generateCode } from "@/lib/codes";
import { ipFromHeaders, rateLimit } from "@/lib/rate-limit";

const TTL_MS = 7 * 24 * 60 * 60 * 1000;

const Body = z.object({
  name: z.string().trim().min(1).max(80),
});

export async function POST(req: Request) {
  const ip = ipFromHeaders(req.headers);
  const rl = rateLimit(`create:${ip}`, 5, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many lists created. Try again later." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Generate unique code (retry up to 5 times — collision probability is negligible)
  let code = generateCode();
  for (let i = 0; i < 5 && codeExists(code); i++) {
    code = generateCode();
  }
  const list = createList({ code, name: parsed.data.name, ttlMs: TTL_MS });
  return NextResponse.json({ code: list.code }, { status: 201 });
}
