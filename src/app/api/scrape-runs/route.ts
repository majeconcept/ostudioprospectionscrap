import { prisma } from "@/lib/db";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const secret = request.headers.get("x-scraper-secret");
  const expected = process.env.SCRAPER_SECRET;
  if (!expected || secret !== expected) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const runs = await prisma.scrapeRun.findMany({
    orderBy: { debutLe: "desc" },
    take: 20,
  });

  return Response.json({ runs });
}
