import { NextResponse } from "next/server";

const N8N         = process.env.N8N_URL         ?? "http://localhost:5678";
const LLM_ADAPTER = process.env.LLM_ADAPTER_URL ?? "http://127.0.0.1:11435";

async function up(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return r.status < 500;
  } catch { return false; }
}

export async function GET() {
  const [n8n, hailo, adapter] = await Promise.all([
    up(`${N8N}/healthz`),
    up("http://127.0.0.1:8000/"),
    up(LLM_ADAPTER),
  ]);
  return NextResponse.json({ "n8n": n8n, "hailo-ollama": hailo, "adapter": adapter });
}
