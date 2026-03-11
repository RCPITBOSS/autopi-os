import { NextResponse } from "next/server";

const N8N = process.env.N8N_URL ?? "http://localhost:5678";

export async function GET() {
  try {
    const [execsRes, wfsRes] = await Promise.all([
      fetch(`${N8N}/api/v1/executions?limit=20`, {
        headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      }),
      fetch(`${N8N}/api/v1/workflows`, {
        headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      }),
    ]);

    const names = new Map<string, string>();
    if (wfsRes.ok) {
      const wfData = await wfsRes.json();
      for (const w of (wfData.data || [])) names.set(w.id, w.name);
    }

    if (!execsRes.ok) return NextResponse.json([]);
    const data = await execsRes.json();

    const execs = (data.data || []).map((ex: Record<string, unknown>) => ({
      id:           ex.id,
      workflowName: names.get(ex.workflowId as string) || (ex.workflowId as string) || "unknown",
      status:       ex.status,
      startedAt:    ex.startedAt,
      duration:     ex.stoppedAt && ex.startedAt
        ? new Date(ex.stoppedAt as string).getTime() - new Date(ex.startedAt as string).getTime()
        : null,
    }));
    return NextResponse.json(execs);
  } catch {
    return NextResponse.json([]);
  }
}
