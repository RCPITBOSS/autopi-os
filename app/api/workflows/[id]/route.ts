import { NextRequest, NextResponse } from "next/server";

const N8N    = process.env.N8N_URL ?? "http://localhost:5678";
const APIKEY = process.env.N8N_API_KEY ?? "";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const r = await fetch(`${N8N}/api/v1/workflows/${id}`, {
      method:  "DELETE",
      headers: { "X-N8N-API-KEY": APIKEY },
      signal:  AbortSignal.timeout(5000),
    });
    if (r.status === 404) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (!r.ok)            return NextResponse.json({ error: "delete failed" }, { status: r.status });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
