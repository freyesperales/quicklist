import { notFound } from "next/navigation";
import { isValidCode } from "@/lib/codes";
import { getItems, getList, maybeCleanupExpired } from "@/lib/db";
import ListView from "@/components/ListView";

export const dynamic = "force-dynamic";

export default async function ListPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code: raw } = await params;
  const code = raw.toUpperCase();
  if (!isValidCode(code)) notFound();

  maybeCleanupExpired();
  const list = getList(code);
  if (!list || list.expiresAt < Date.now()) notFound();
  const items = getItems(code);

  return <ListView initialList={list} initialItems={items} />;
}
