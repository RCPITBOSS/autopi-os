import { NextResponse } from "next/server";

const N8N         = process.env.N8N_URL         ?? "http://localhost:5678";
const LLM_ADAPTER = process.env.LLM_ADAPTER_URL ?? "http://127.0.0.1:11435";
const LLM_MODEL   = process.env.LLM_MODEL       ?? "llama3.2:3b";

export async function POST(req: Request) {
  const { taskId, inputs } = await req.json();

  // ── LLM prompt ──────────────────────────────────────────────────────────
  if (taskId === "llm-prompt") {
    const prompt = String(inputs?.prompt || "").trim();
    if (!prompt) return NextResponse.json({ error: "prompt is required" });
    try {
      const r = await fetch(`${LLM_ADAPTER}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: LLM_MODEL,
          messages: [{ role: "user", content: prompt }],
          max_tokens: parseInt(inputs?.max_tokens) || 256,
        }),
        signal: AbortSignal.timeout(60000),
      });
      const d = await r.json();
      const reply = d.choices?.[0]?.message?.content || "no reply";
      return NextResponse.json({ output: reply });
    } catch (e) {
      return NextResponse.json({ error: String(e) });
    }
  }

  // ── Telegram send ────────────────────────────────────────────────────────
  if (taskId === "telegram-send") {
    const message = String(inputs?.message || "").trim();
    if (!message) return NextResponse.json({ error: "message is required" });
    const token  = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return NextResponse.json({ error: "env vars not set" });
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message }),
    });
    const d = await r.json();
    return NextResponse.json(d.ok ? { output: `sent — message_id ${d.result.message_id}` } : { error: "telegram error" });
  }

  // ── System report ────────────────────────────────────────────────────────
  if (taskId === "system-report") {
    try {
      const base = process.env.NEXT_PUBLIC_BASE_URL || "http://127.0.0.1:3000";
      const [sysR, svcR] = await Promise.all([
        fetch(`${base}/api/system`).then(r => r.json()),
        fetch(`${base}/api/services`).then(r => r.json()),
      ]);
      const lines = [
        `CPU:     ${sysR.cpu ?? "?"}%`,
        `MEMORY:  ${sysR.mem ?? "?"}%`,
        `TEMP:    ${sysR.temp ?? "?"}°C`,
        `UPTIME:  ${sysR.uptime ?? "?"}`,
        "",
        `n8n:           ${svcR["n8n"]          ? "ONLINE" : "OFFLINE"}`,
        `hailo-ollama:  ${svcR["hailo-ollama"] ? "ONLINE" : "OFFLINE"}`,
        `adapter:       ${svcR["adapter"]       ? "ONLINE" : "OFFLINE"}`,
      ];
      return NextResponse.json({ output: lines.join("\n") });
    } catch (e) {
      return NextResponse.json({ error: String(e) });
    }
  }

  // ── n8n trigger ──────────────────────────────────────────────────────────
  if (taskId === "n8n-trigger") {
    const wfId = String(inputs?.workflowId || "").trim();
    if (!wfId) return NextResponse.json({ error: "workflowId is required" });
    try {
      // Fetch workflow data then run it
      const wfR = await fetch(`${N8N}/rest/workflows/${wfId}`, {
        headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
        signal: AbortSignal.timeout(5000),
      });
      if (!wfR.ok) return NextResponse.json({ error: `workflow ${wfId} not found` });
      const wf = (await wfR.json()).data;
      const runR = await fetch(`${N8N}/rest/workflows/${wfId}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-N8N-API-KEY": process.env.N8N_API_KEY || "",
        },
        body: JSON.stringify({
          workflowData: wf,
          startNodes: wf.nodes
            .filter((n: { type: string }) => n.type === "n8n-nodes-base.manualTrigger")
            .map((n: { name: string; type: string }) => ({ name: n.name, type: n.type })),
        }),
        signal: AbortSignal.timeout(5000),
      });
      const run = await runR.json();
      const execId = run.data?.executionId;
      return NextResponse.json({ output: execId ? `triggered — execution #${execId}` : "triggered" });
    } catch (e) {
      return NextResponse.json({ error: String(e) });
    }
  }

  return NextResponse.json({ error: "unknown task" });
}
