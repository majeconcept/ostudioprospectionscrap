"use server";

import { prisma } from "@/lib/db";
import { execFile } from "child_process";
import path from "path";
import { revalidatePath } from "next/cache";

// ─── Pipeline Engine (prospect-engine VPS) ───────────────────────────────────

const ENGINE_URL = process.env.PROSPECT_ENGINE_URL ?? "http://204.168.193.83:3456";
const ENGINE_SECRET = process.env.PROSPECT_ENGINE_SECRET ?? "dev-secret";

export async function triggerPipelineEngine(input: {
  query: string;
  ville: string;
  canton?: string;
  lang: "fr" | "de" | "it";
  limit: number;
  source: string;
}): Promise<{ ok: boolean; jobId?: string; error?: string }> {
  try {
    const res = await fetch(`${ENGINE_URL}/run`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-engine-secret": ENGINE_SECRET,
      },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const err = await res.text();
      return { ok: false, error: `Engine error ${res.status}: ${err}` };
    }
    const data = await res.json() as { ok: boolean; jobId: string };
    revalidatePath("/scraping");
    return { ok: true, jobId: data.jobId };
  } catch (err) {
    return { ok: false, error: `Impossible de joindre le moteur de scraping: ${String(err)}` };
  }
}

export async function getPipelineJobs(): Promise<Array<{
  id: string; query: string; ville: string; lang: string;
  status: string; total: number; done: number; errors: number;
  startedAt: Date | null; createdAt: Date;
}>> {
  try {
    const res = await fetch(`${ENGINE_URL}/jobs?limit=10`, {
      headers: { "x-engine-secret": ENGINE_SECRET },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return [];
    return res.json() as Promise<Array<{
      id: string; query: string; ville: string; lang: string;
      status: string; total: number; done: number; errors: number;
      startedAt: Date | null; createdAt: Date;
    }>>;
  } catch { return []; }
}

export async function stopScrapeRuns(): Promise<void> {
  await prisma.scrapeRun.updateMany({
    where: { statut: "en_cours" },
    data: { statut: "erreur", finLe: new Date() },
  });
  revalidatePath("/scraping");
}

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
