import { NextResponse } from "next/server";
import config from "@/lib/config";

async function up(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return r.status < 500;
  } catch { return false; }
}

export async function GET() {
  const results: Record<string, boolean> = {};

  await Promise.all(
    config.services.map(async (svc) => {
      let url: string;
      if (svc.healthUrl) {
        url = svc.healthUrl;
      } else if (svc.name === "n8n") {
        url = `${config.n8nUrl}/healthz`;
      } else if (svc.name === "llm-adapter") {
        url = config.llmAdapterUrl;
      } else {
        url = `http://localhost:${svc.port}/`;
      }
      results[svc.name] = await up(url);
    })
  );

  return NextResponse.json(results);
}
