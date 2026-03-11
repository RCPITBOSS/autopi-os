import { NextResponse } from "next/server";

const LLM_ADAPTER = process.env.LLM_ADAPTER_URL ?? "http://127.0.0.1:11435";
const LLM_MODEL   = process.env.LLM_MODEL       ?? "llama3.2:3b";

export async function POST(_req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;

  if (action === "ping") {
    const t = Date.now();
    try {
      await fetch(`${LLM_ADAPTER}/`, { signal: AbortSignal.timeout(3000) });
      return NextResponse.json({ result: `pong — ${Date.now() - t}ms` });
    } catch {
      return NextResponse.json({ result: "no response" });
    }
  }

  if (action === "tg-test") {
    const token  = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chatId) return NextResponse.json({ result: "env vars not set" });
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: "AutoPi dashboard ping ✓" }),
    });
    const d = await r.json();
    return NextResponse.json({ result: d.ok ? "message sent" : "failed" });
  }

  if (action === "llm-test") {
    const t = Date.now();
    try {
      const r = await fetch(`${LLM_ADAPTER}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: LLM_MODEL,
          messages: [{ role: "user", content: "Reply with exactly: ONLINE" }],
          max_tokens: 8,
        }),
        signal: AbortSignal.timeout(30000),
      });
      const d = await r.json();
      const reply = d.choices?.[0]?.message?.content?.trim() || "no reply";
      return NextResponse.json({ result: `${reply} (${Date.now() - t}ms)` });
    } catch {
      return NextResponse.json({ result: "no response" });
    }
  }

  return NextResponse.json({ result: "unknown action" });
}
