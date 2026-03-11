import { notFound } from "next/navigation";

const N8N = process.env.N8N_URL ?? "http://localhost:5678";

const SECTION = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--purple2)",
};

interface RawExec {
  id: string;
  status: string;
  mode: string;
  startedAt: string;
  stoppedAt: string | null;
  workflowId?: string;
  workflowData?: { name?: string };
  data?: {
    resultData?: {
      runData?: Record<string, Array<{
        executionStatus: string;
        executionTime: number;
        data?: { main?: Array<Array<{ json?: Record<string, unknown> }>> };
      }>>;
    };
  };
}

async function getExecution(id: string): Promise<RawExec | null> {
  try {
    const r = await fetch(
      `${N8N}/api/v1/executions/${id}?includeData=true`,
      {
        headers: { "X-N8N-API-KEY": process.env.N8N_API_KEY || "" },
        signal: AbortSignal.timeout(4000),
        cache: "no-store",
      }
    );
    if (!r.ok) return null;
    return (await r.json()) ?? null;
  } catch { return null; }
}

function extractNodeOutputs(ex: RawExec): Record<string, string> {
  const runData = ex.data?.resultData?.runData;
  if (!runData) return {};
  const results: Record<string, string> = {};
  for (const [nodeName, runs] of Object.entries(runData)) {
    const run = runs[0];
    if (!run) continue;
    const items = run.data?.main?.[0];
    if (!items?.length) continue;
    const json = items[0]?.json;
    if (!json) continue;
    // Try to extract meaningful text content
    const text = json.text ?? json.content ?? json.message ?? JSON.stringify(json, null, 2);
    results[nodeName] = String(text);
  }
  return results;
}

const STATUS_COLOR: Record<string, string> = {
  success: "var(--green)",
  error:   "var(--pink)",
  running: "var(--cyan)",
  waiting: "var(--orange)",
};

export default async function ExecutionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ex = await getExecution(id);
  if (!ex) notFound();

  const duration = ex.stoppedAt && ex.startedAt
    ? new Date(ex.stoppedAt).getTime() - new Date(ex.startedAt).getTime()
    : null;

  const outputs = extractNodeOutputs(ex);
  const statusColor = STATUS_COLOR[ex.status] || "var(--muted)";

  const metaRows = [
    { label: "ID",         value: `#${ex.id}` },
    { label: "WORKFLOW",   value: ex.workflowData?.name || ex.workflowId || "unknown" },
    { label: "STATUS",     value: ex.status.toUpperCase(), color: statusColor },
    { label: "MODE",       value: ex.mode },
    { label: "STARTED",    value: new Date(ex.startedAt).toLocaleString("en-US", { hour12: false }) },
    { label: "STOPPED",    value: ex.stoppedAt ? new Date(ex.stoppedAt).toLocaleString("en-US", { hour12: false }) : "—" },
    { label: "DURATION",   value: duration ? `${duration}ms` : "—" },
  ];

  return (
    <div style={{ padding: "32px", minHeight: "calc(100vh - 56px)" }}>
      <a href="/tasks" style={{
        fontFamily: "var(--font-share-tech)", fontSize: "12px",
        letterSpacing: "2px", color: "var(--muted)",
        display: "inline-flex", alignItems: "center", gap: "6px",
        marginBottom: "24px",
      }}>← BACK TO TASKS</a>

      <div style={{ marginBottom: "28px" }}>
        <div style={{ ...SECTION, opacity: 0.6, marginBottom: "6px" }}>// EXECUTION_DETAIL</div>
        <h1 style={{
          fontFamily: "var(--font-bebas)", fontSize: "36px",
          letterSpacing: "2px", color: "#fff", lineHeight: 1,
        }}>
          EXECUTION <span style={{ color: statusColor }}>#{ex.id}</span>
        </h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: "16px", alignItems: "start" }}>

        <div style={{ border: "1px solid var(--border)", borderTop: `2px solid ${statusColor}` }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // META
          </div>
          {metaRows.map(row => (
            <div key={row.label} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 16px", borderBottom: "1px solid var(--border)",
              background: "var(--surface)",
            }}>
              <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "1px", color: "var(--muted)" }}>
                {row.label}
              </span>
              <span style={{
                fontFamily: "var(--font-share-tech)", fontSize: "13px",
                color: row.color || "#fff", textAlign: "right", maxWidth: "200px",
                overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              }}>
                {row.value}
              </span>
            </div>
          ))}
        </div>

        <div style={{ border: "1px solid var(--border)" }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // NODE_OUTPUTS
          </div>
          {Object.keys(outputs).length === 0 ? (
            <div style={{
              padding: "20px 16px", background: "var(--surface)",
              fontFamily: "var(--font-share-tech)", fontSize: "13px",
              color: "var(--muted)",
            }}>
              no output data available
            </div>
          ) : (
            Object.entries(outputs).map(([nodeName, val]) => (
              <div key={nodeName} style={{ borderBottom: "1px solid var(--border)", background: "var(--surface)" }}>
                <div style={{ ...SECTION, padding: "8px 16px", borderBottom: "1px solid var(--border)", opacity: 0.6 }}>
                  // {nodeName.toUpperCase().replace(/\s+/g, "_")}
                </div>
                <pre style={{
                  padding: "14px 16px", margin: 0,
                  fontFamily: "var(--font-share-tech)", fontSize: "13px",
                  color: "var(--text)", whiteSpace: "pre-wrap",
                  wordBreak: "break-word", lineHeight: 1.6,
                }}>{val}</pre>
              </div>
            ))
          )}

          <details style={{ borderTop: "1px solid var(--border)" }}>
            <summary style={{
              padding: "10px 16px", cursor: "pointer", background: "rgba(4,4,8,0.5)",
              fontFamily: "var(--font-share-tech)", fontSize: "12px",
              letterSpacing: "2px", color: "var(--muted)",
              listStyle: "none",
            }}>
              // RAW_DATA (click to expand)
            </summary>
            <pre style={{
              padding: "16px", margin: 0,
              fontFamily: "var(--font-share-tech)", fontSize: "11px",
              color: "rgba(232,232,240,0.3)", whiteSpace: "pre-wrap",
              wordBreak: "break-all", maxHeight: "400px", overflowY: "auto",
              background: "#020205",
            }}>
              {JSON.stringify(ex.data, null, 2)}
            </pre>
          </details>
        </div>

      </div>
    </div>
  );
}
