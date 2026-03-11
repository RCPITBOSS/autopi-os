"use client";
import { useEffect, useState, useCallback } from "react";

const MONO: React.CSSProperties = { fontFamily: "var(--font-share-tech)" };
const SECTION: React.CSSProperties = {
  ...MONO, fontSize: "12px", letterSpacing: "2px", color: "var(--purple2)",
};

interface LastExec {
  id: string;
  status: string;
  startedAt: string;
  duration: number | null;
}
interface Workflow {
  id: string;
  name: string;
  active: boolean;
  triggerCount: number;
  updatedAt: string;
  lastExec: LastExec | null;
}

const STATUS_COLOR: Record<string, string> = {
  success: "var(--green)",
  error:   "var(--pink)",
  running: "var(--cyan)",
  waiting: "var(--orange)",
};

function timeAgo(ts: string): string {
  const s = Math.floor((Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60)  return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type RunState = "idle" | "running" | "done" | "error";

function WorkflowRow({
  wf, onRan, onDeleted,
}: {
  wf: Workflow;
  onRan: () => void;
  onDeleted: () => void;
}) {
  const [runState,    setRunState]    = useState<RunState>("idle");
  const [runResult,   setRunResult]   = useState<{ executionId?: string; error?: string } | null>(null);
  const [deleting,    setDeleting]    = useState(false);

  const trigger = async () => {
    setRunState("running");
    setRunResult(null);
    try {
      const r = await fetch(`/api/workflows/${wf.id}/run`, { method: "POST" });
      const d = await r.json();
      if (d.error) {
        setRunState("error");
        setRunResult({ error: d.error });
      } else {
        setRunState("done");
        setRunResult({ executionId: d.executionId });
        setTimeout(() => { setRunState("idle"); setRunResult(null); onRan(); }, 4000);
      }
    } catch (e) {
      setRunState("error");
      setRunResult({ error: String(e) });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${wf.name}"?`)) return;
    setDeleting(true);
    try {
      const r = await fetch(`/api/workflows/${wf.id}`, { method: "DELETE" });
      const d = await r.json();
      if (d.error) { alert(`Delete failed: ${d.error}`); setDeleting(false); }
      else onDeleted();
    } catch (e) {
      alert(`Delete failed: ${e}`);
      setDeleting(false);
    }
  };

  const accentColor = wf.active ? "var(--green)" : "rgba(232,232,240,0.15)";
  const exStatus    = wf.lastExec?.status;
  const exColor     = exStatus ? (STATUS_COLOR[exStatus] ?? "var(--muted)") : "var(--muted)";

  const btnBg    = runState === "idle" ? "var(--orange)" : "transparent";
  const btnColor =
    runState === "running" ? "var(--cyan)"  :
    runState === "done"    ? "var(--green)" :
    runState === "error"   ? "var(--pink)"  : "var(--orange)";
  const btnLabel =
    runState === "running" ? "RUNNING..." :
    runState === "done"    ? `✓ #${runResult?.executionId}` :
    runState === "error"   ? "ERROR" : "RUN →";

  return (
    <div style={{
      display: "grid", gridTemplateColumns: "3px 1fr auto",
      background: "var(--surface)",
      borderLeft: "1px solid var(--border)",
      borderRight: "1px solid var(--border)",
      borderTop: "1px solid var(--border)",
    }}>
      {/* Active bar */}
      <div style={{ background: accentColor }} />

      {/* Main content */}
      <div style={{ padding: "18px 24px", display: "flex", alignItems: "center", gap: "32px" }}>

        {/* Name + badge */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "6px" }}>
            <span style={{
              fontFamily: "var(--font-bebas)", fontSize: "22px",
              letterSpacing: "1px", color: "#fff",
              overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
            }}>
              {wf.name}
            </span>
            <span style={{
              ...MONO, fontSize: "10px", letterSpacing: "2px", flexShrink: 0,
              color:      wf.active ? "var(--green)"         : "var(--muted)",
              background: wf.active ? "rgba(34,197,94,0.12)" : "rgba(232,232,240,0.06)",
              padding: "2px 8px",
            }}>
              {wf.active ? "ACTIVE" : "INACTIVE"}
            </span>
          </div>
          <div style={{ ...MONO, fontSize: "12px", color: "var(--muted)", letterSpacing: "1px" }}>
            {wf.id}
          </div>
        </div>

        {/* Last execution */}
        <div style={{ flexShrink: 0, textAlign: "right" }}>
          <div style={{ ...SECTION, opacity: 0.5, marginBottom: "4px" }}>LAST RUN</div>
          {wf.lastExec ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", justifyContent: "flex-end" }}>
                <div style={{ width: "6px", height: "6px", background: exColor, boxShadow: `0 0 6px ${exColor}`, flexShrink: 0 }} />
                <span style={{ ...MONO, fontSize: "13px", color: exColor }}>
                  {exStatus?.toUpperCase()}
                </span>
              </div>
              <div style={{ ...MONO, fontSize: "12px", color: "var(--muted)", marginTop: "2px" }}>
                {timeAgo(wf.lastExec.startedAt)}
                {wf.lastExec.duration != null && ` · ${wf.lastExec.duration}ms`}
              </div>
            </>
          ) : (
            <span style={{ ...MONO, fontSize: "12px", color: "var(--muted)" }}>never run</span>
          )}
        </div>

        {/* Trigger count */}
        <div style={{ flexShrink: 0, textAlign: "right" }}>
          <div style={{ ...SECTION, opacity: 0.5, marginBottom: "4px" }}>TRIGGERS</div>
          <span style={{
            fontFamily: "var(--font-bebas)", fontSize: "24px",
            color: "var(--purple2)", letterSpacing: "1px",
            textShadow: "0 0 12px rgba(167,139,250,0.4)",
          }}>
            {wf.triggerCount}
          </span>
        </div>
      </div>

      {/* Actions column */}
      <div style={{
        padding: "16px 20px",
        display: "flex", flexDirection: "column", alignItems: "flex-end",
        justifyContent: "center", gap: "8px",
        borderLeft: "1px solid var(--border)",
        minWidth: "160px",
      }}>
        {/* RUN */}
        <button
          onClick={trigger}
          disabled={runState === "running"}
          style={{
            ...MONO, fontSize: "12px", letterSpacing: "2px",
            color:       runState === "idle" ? "#000" : btnColor,
            background:  btnBg,
            border:      `1px solid ${btnColor}`,
            padding:     "7px 14px",
            cursor:      runState === "running" ? "default" : "pointer",
            width:       "120px", textAlign: "center",
          }}
        >
          {runState === "running"
            ? <span>{btnLabel}<span className="blink">_</span></span>
            : btnLabel}
        </button>

        {/* EDIT + DELETE row */}
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <a
            href={`${process.env.N8N_URL ?? "http://localhost:5678"}/workflow/${wf.id}`}
            target="_blank"
            rel="noreferrer"
            style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: "var(--purple2)", padding: "4px 10px",
              border: "1px solid rgba(167,139,250,0.25)",
            }}
          >
            EDIT ↗
          </a>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: deleting ? "var(--muted)" : "var(--pink)",
              background: "transparent",
              border: `1px solid ${deleting ? "var(--border)" : "rgba(236,72,153,0.3)"}`,
              padding: "4px 10px", cursor: deleting ? "default" : "pointer",
            }}
          >
            {deleting ? "..." : "DELETE"}
          </button>
        </div>

        {/* Run error */}
        {runState === "error" && runResult?.error && (
          <span style={{ ...MONO, fontSize: "11px", color: "var(--pink)", maxWidth: "140px", textAlign: "right" }}>
            {runResult.error.slice(0, 60)}
          </span>
        )}
      </div>
    </div>
  );
}

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/workflows");
      if (r.ok) { setWorkflows(await r.json()); setLastFetch(new Date()); }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div style={{ padding: "32px", minHeight: "calc(100vh - 56px)" }}>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        marginBottom: "28px",
      }}>
        <div>
          <div style={{ ...SECTION, opacity: 0.6, marginBottom: "6px" }}>// WORKFLOW_REGISTRY</div>
          <h1 style={{
            fontFamily: "var(--font-bebas)", fontSize: "40px",
            letterSpacing: "2px", color: "#fff", lineHeight: 1, margin: 0,
          }}>
            WORKFLOWS
          </h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          {lastFetch && (
            <span style={{ ...MONO, fontSize: "11px", color: "var(--muted)", marginRight: "6px" }}>
              last {timeAgo(lastFetch.toISOString())}
            </span>
          )}

          {/* Create chips */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ ...MONO, fontSize: "11px", letterSpacing: "2px", color: "var(--muted)" }}>CREATE A WORKFLOW:</span>
            <span style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: "var(--purple2)", border: "1px solid var(--purple)",
              padding: "5px 10px",
            }}>OPEN TERMINAL</span>
            <span style={{ ...MONO, fontSize: "11px", color: "var(--muted)" }}>→</span>
            <span style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: "var(--purple2)", border: "1px solid var(--purple)",
              padding: "5px 10px",
            }}>RUN CLAUDE</span>
            <span style={{ ...MONO, fontSize: "11px", color: "var(--muted)" }}>→</span>
            <span style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: "var(--purple2)", border: "1px solid var(--purple)",
              padding: "5px 10px",
            }}>DESCRIBE YOUR WORKFLOW</span>
          </div>

          {/* n8n editor link */}
          <span style={{ ...MONO, fontSize: "10px", color: "var(--muted)" }}>OR</span>
          <a
            href={process.env.N8N_URL ?? "http://localhost:5678"}
            target="_blank"
            rel="noreferrer"
            style={{
              ...MONO, fontSize: "11px", letterSpacing: "2px",
              color: "var(--purple2)", border: "1px solid var(--purple)",
              padding: "5px 10px",
            }}
          >
            OPEN N8N ↗
          </a>
        </div>
      </div>

      {/* Column headers */}
      <div style={{
        display: "grid", gridTemplateColumns: "3px 1fr auto",
        background: "rgba(124,58,237,0.06)",
        border: "1px solid var(--border)",
        borderBottom: "2px solid var(--border)",
      }}>
        <div />
        <div style={{
          padding: "8px 24px",
          display: "grid", gridTemplateColumns: "1fr 140px 100px",
          gap: "32px",
        }}>
          {["WORKFLOW", "LAST RUN", "TRIGGERS"].map(h => (
            <span key={h} style={{ ...SECTION, opacity: 0.5 }}>{h}</span>
          ))}
        </div>
        <div style={{ padding: "8px 20px", borderLeft: "1px solid var(--border)", minWidth: "160px" }}>
          <span style={{ ...SECTION, opacity: 0.5 }}>ACTIONS</span>
        </div>
      </div>

      {/* Rows */}
      {loading ? (
        <div style={{ ...SECTION, opacity: 0.4, padding: "32px 0" }}>// LOADING...</div>
      ) : workflows.length === 0 ? (
        <div style={{
          border: "1px solid var(--border)", borderTop: "none",
          background: "var(--surface)", padding: "32px",
          ...MONO, fontSize: "13px", color: "var(--muted)", textAlign: "center",
        }}>
          no workflows found
        </div>
      ) : (
        <div style={{ borderBottom: "1px solid var(--border)" }}>
          {workflows.map(wf => (
            <WorkflowRow key={wf.id} wf={wf} onRan={load} onDeleted={load} />
          ))}
        </div>
      )}

      {/* Footer stats */}
      {!loading && workflows.length > 0 && (
        <div style={{
          display: "flex", gap: "24px", marginTop: "16px",
          ...MONO, fontSize: "12px", color: "var(--muted)",
        }}>
          <span>{workflows.filter(w => w.active).length} active</span>
          <span>{workflows.filter(w => !w.active).length} inactive</span>
          <span>{workflows.length} total</span>
        </div>
      )}
    </div>
  );
}
