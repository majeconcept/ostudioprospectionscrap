"use server";

import { prisma } from "@/lib/db";
import { execFile } from "child_process";
import path from "path";
import { revalidatePath } from "next/cache";

export async function triggerZefixScraper(): Promise<{ ok: boolean; error?: string }> {
  // Vérifier qu'aucun run n'est déjà en cours
  const running = await prisma.scrapeRun.findFirst({
    where: { statut: "en_cours" },
  });
  if (running) {
    return { ok: false, error: "Un scraper est déjà en cours" };
  }

  const projectRoot = process.cwd();
  const scriptPath = path.join(projectRoot, "scripts/scraper/zefix.ts");
  const tsxBin = path.join(projectRoot, "node_modules/.bin/tsx");

  // Lancer en arrière-plan (fire & forget)
  execFile(
    tsxBin,
    ["--env-file=.env.local", scriptPath],
    { cwd: projectRoot, timeout: 10 * 60 * 1000 },
    (err) => {
      if (err) console.error("[trigger/zefix]", err.message);
    }
  );

  revalidatePath("/scraping");
  return { ok: true };
}
