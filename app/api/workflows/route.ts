import { NextResponse } from "next/server";

const APIKEY = process.env.N8N_API_KEY ?? "";
const N8N    = process.env.N8N_URL ?? "http://localhost:5678";

interface N8nExecution {
  id: string;
  status: string;
  startedAt: string;
  stoppedAt: string | null;
  workflowId: string;
}

interface N8nWorkflow {
  id: string;
  name: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  triggerCount: number;
  nodes?: { type: string }[];
}

async function lastExec(workflowId: string): Promise<N8nExecution | null> {
  try {
    const r = await fetch(
      `${N8N}/api/v1/executions?workflowId=${workflowId}&limit=1`,
      { headers: { "X-N8N-API-KEY": APIKEY }, signal: AbortSignal.timeout(3000), cache: "no-store" }
    );
    if (!r.ok) return null;
    const d = await r.json();
    return d.data?.[0] ?? null;
  } catch { return null; }
}

export async function GET() {
  try {
    const r = await fetch(`${N8N}/api/v1/workflows`, {
      headers: { "X-N8N-API-KEY": APIKEY },
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!r.ok) return NextResponse.json({ error: "n8n unreachable" }, { status: 502 });

    const { data: workflows }: { data: N8nWorkflow[] } = await r.json();

    const enriched = await Promise.all(
      workflows.map(async (wf) => {
        const ex = await lastExec(wf.id);
        return {
          id:           wf.id,
          name:         wf.name,
          active:       wf.active,
          triggerCount: wf.triggerCount,
          updatedAt:    wf.updatedAt,
          lastExec: ex ? {
            id:        ex.id,
            status:    ex.status,
            startedAt: ex.startedAt,
            duration:  ex.stoppedAt
              ? new Date(ex.stoppedAt).getTime() - new Date(ex.startedAt).getTime()
              : null,
          } : null,
        };
      })
    );

    // Sort: active first, then by last run desc
    enriched.sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      const ta = a.lastExec?.startedAt ?? a.updatedAt;
      const tb = b.lastExec?.startedAt ?? b.updatedAt;
      return new Date(tb).getTime() - new Date(ta).getTime();
    });

    return NextResponse.json(enriched);
  } catch {
    return NextResponse.json([]);
  }
}
