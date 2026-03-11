import { NextRequest, NextResponse } from "next/server";

const N8N = process.env.N8N_URL ?? "http://localhost:5678";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    // Login to get session cookie
    const loginRes = await fetch(`${N8N}/rest/login`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        emailOrLdapLoginId: process.env.N8N_USER,
        password:           process.env.N8N_PASS,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!loginRes.ok) return NextResponse.json({ error: "login failed" }, { status: 401 });
    const cookie = loginRes.headers.get("set-cookie") ?? "";

    // Fetch full workflow data
    const wfRes = await fetch(`${N8N}/rest/workflows/${id}`, {
      headers: { Cookie: cookie },
      signal:  AbortSignal.timeout(4000),
    });
    if (!wfRes.ok) return NextResponse.json({ error: "workflow not found" }, { status: 404 });
    const { data: wfData } = await wfRes.json();

    // Trigger execution
    const runRes = await fetch(`${N8N}/rest/workflows/${id}/run`, {
      method:  "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie },
      body:    JSON.stringify({ workflowData: wfData }),
      signal:  AbortSignal.timeout(10000),
    });
    const runData = await runRes.json();
    if (!runRes.ok) return NextResponse.json({ error: runData.message ?? "run failed" }, { status: 500 });

    const executionId = runData.data?.executionId;
    return NextResponse.json({ executionId });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
