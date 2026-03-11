import { NextResponse } from "next/server";

const N8N = process.env.N8N_URL ?? "http://localhost:5678";

export interface Notification {
  id:     string;
  type:   "workflow" | "telegram" | "system";
  title:  string;
  detail: string;
  status: "success" | "error" | "warning" | "info";
  ts:     string;
  meta?:  Record<string, string>;
}

async function fetchWorkflowNames(): Promise<Map<string, string>> {
  try {
    const r = await fetch(`${N8N}/api/v1/workflows`, {
      headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!r.ok) return new Map();
    const data = await r.json();
    return new Map((data.data || []).map((w: { id: string; name: string }) => [w.id, w.name]));
  } catch { return new Map(); }
}

async function fetchWorkflowNotifications(names: Map<string, string>): Promise<Notification[]> {
  try {
    const r = await fetch(`${N8N}/api/v1/executions?limit=30`, {
      headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!r.ok) return [];
    const data = await r.json();
    return (data.data || []).map((ex: {
      id: string; status: string; mode: string;
      startedAt: string; stoppedAt: string | null; workflowId: string;
    }): Notification => {
      const wfName = names.get(ex.workflowId) || ex.workflowId;
      const duration = ex.stoppedAt
        ? new Date(ex.stoppedAt).getTime() - new Date(ex.startedAt).getTime()
        : null;
      return {
        id:     `wf-${ex.id}`,
        type:   "workflow",
        title:  wfName,
        detail: `execution #${ex.id} · ${ex.mode} · ${duration != null ? duration + "ms" : "running"}`,
        status: ex.status === "success" ? "success" : ex.status === "error" ? "error" : "info",
        ts:     ex.startedAt,
        meta:   { execId: ex.id, workflowId: ex.workflowId },
      };
    });
  } catch { return []; }
}

async function fetchTelegramNotifications(): Promise<Notification[]> {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token) return [];
    const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=20`, {
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!r.ok) return [];
    const data = await r.json();
    if (!data.ok || !data.result?.length) return [];
    return data.result
      .filter((u: { message?: unknown }) => u.message)
      .map((u: {
        update_id: number;
        message: { text?: string; date: number; from?: { first_name?: string; username?: string } };
      }): Notification => {
        const msg = u.message;
        const from = msg.from?.first_name || msg.from?.username || "unknown";
        return {
          id:     `tg-${u.update_id}`,
          type:   "telegram",
          title:  `message from ${from}`,
          detail: msg.text || "(no text)",
          status: "info",
          ts:     new Date(msg.date * 1000).toISOString(),
        };
      });
  } catch { return []; }
}

export async function GET() {
  const names = await fetchWorkflowNames();
  const [workflows, telegram] = await Promise.all([
    fetchWorkflowNotifications(names),
    fetchTelegramNotifications(),
  ]);
  const all = [...workflows, ...telegram].sort(
    (a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime()
  );
  return NextResponse.json(all);
}
