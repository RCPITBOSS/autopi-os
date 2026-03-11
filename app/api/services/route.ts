import { NextResponse } from "next/server";

async function up(url: string) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return r.status < 500;
  } catch { return false; }
}

export async function GET() {
  const [n8n, hailo, adapter] = await Promise.all([
    up("http://100.97.101.72:5678/healthz"),
    up("http://127.0.0.1:8000/"),
    up("http://127.0.0.1:11435/"),
  ]);
  return NextResponse.json({ "n8n": n8n, "hailo-ollama": hailo, "adapter": adapter });
}
