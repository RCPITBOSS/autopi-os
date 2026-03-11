import { NextRequest } from "next/server";

const LLM_ADAPTER = process.env.LLM_ADAPTER_URL ?? "http://127.0.0.1:11435";
const LLM_MODEL   = process.env.LLM_MODEL       ?? "llama3.2:3b";
const BASE_URL    = process.env.NEXT_PUBLIC_BASE_URL  ?? "http://127.0.0.1:3000";

export async function POST(request: NextRequest) {
  const { taskId, inputs } = await request.json();

  if (taskId === "llm-prompt") {
    const prompt = inputs?.prompt || "";
    const maxTok = parseInt(inputs?.max_tokens) || 256;

    const upstream = await fetch(`${LLM_ADAPTER}/v1/chat/completions`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model:      LLM_MODEL,
        messages:   [{ role: "user", content: prompt }],
        stream:     true,
        max_tokens: maxTok,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!upstream.ok) {
      return new Response("upstream error", { status: 502 });
    }

    const encoder = new TextEncoder();
    const reader  = upstream.body!.getReader();
    const decoder = new TextDecoder();
    let   buf     = "";

    const out = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const lines = buf.split("\n");
            buf = lines.pop() ?? "";
            for (const line of lines) {
              if (!line.startsWith("data: ")) continue;
              const json = line.slice(6).trim();
              if (json === "[DONE]") { controller.close(); return; }
              try {
                const chunk   = JSON.parse(json);
                const content = chunk.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch { /* ignore malformed */ }
            }
          }
        } finally {
          try { controller.close(); } catch { /* ignore */ }
        }
      },
      cancel() { reader.cancel(); },
    });

    return new Response(out, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  // Non-streaming tasks — proxy to /api/tasks/run
  const r = await fetch(`${BASE_URL}/api/tasks/run`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskId, inputs }),
    signal: AbortSignal.timeout(15000),
  });
  const data = await r.json();
  return Response.json(data);
}
