import { execSync } from "child_process";

function run(cmd: string) {
  try { return execSync(cmd, { encoding: "utf8", timeout: 2000 }).trim(); }
  catch { return ""; }
}

function getStats() {
  const cpuLine  = run("top -bn1 | grep 'Cpu(s)'");
  const memLine  = run("free | grep Mem");
  const tempLine = run("cat /sys/class/thermal/thermal_zone0/temp");
  const uptLine  = run("uptime -p");

  const cpuM  = cpuLine.match(/([\d.]+)\s+id/);
  const cpu   = cpuM ? Math.round(100 - parseFloat(cpuM[1])) : null;

  const memP  = memLine.split(/\s+/);
  const mem   = memP[1] ? Math.round((parseInt(memP[2]) / parseInt(memP[1])) * 100) : null;
  const temp  = tempLine ? Math.round(parseInt(tempLine) / 1000) : null;
  const uptime = uptLine.replace("up ", "")
    .replace(/(\d+) hours?/, "$1h")
    .replace(/(\d+) minutes?/, "$1m")
    .trim();

  return { cpu, mem, temp, uptime };
}

export async function GET(request: Request) {
  const encoder = new TextEncoder();
  let active = true;
  request.signal.addEventListener("abort", () => { active = false; });

  const stream = new ReadableStream({
    async start(controller) {
      while (active) {
        try {
          const data = getStats();
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch { /* ignore */ }
        await new Promise<void>(r => setTimeout(r, 2000));
      }
      try { controller.close(); } catch { /* ignore */ }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type":  "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "Connection":    "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
