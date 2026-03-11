"use client";
import { useEffect, useState } from "react";

interface Exec { id: string; workflowName: string; status: string; startedAt: string; duration: number | null; }
const SC: Record<string, string> = { success: "var(--green)", error: "var(--pink)", running: "var(--cyan)" };

export default function RecentExecutions() {
  const [execs, setExecs] = useState<Exec[]>([]);
  useEffect(() => {
    const load = () => fetch("/api/executions").then(r => r.json()).then(setExecs).catch(() => {});
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  return (
    <div style={{ border: "1px solid var(--border)", marginTop: "16px" }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "10px 16px", borderBottom: "1px solid var(--border)",
        background: "rgba(124,58,237,0.08)",
      }}>
        <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "2px", color: "var(--purple2)" }}>// RECENT_EXECUTIONS</span>
        <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)" }}>refreshes every 10s</span>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "64px 1fr 110px 90px 80px",
        padding: "8px 16px", borderBottom: "1px solid var(--border)",
        background: "var(--surface)",
        fontFamily: "var(--font-share-tech)", fontSize: "12px",
        letterSpacing: "1px", color: "var(--muted)",
      }}>
        <span>ID</span><span>WORKFLOW</span><span>STARTED</span><span>DURATION</span><span>STATUS</span>
      </div>

      {execs.length === 0 ? (
        <div style={{
          padding: "20px 16px", background: "var(--surface)",
          fontFamily: "var(--font-share-tech)", fontSize: "13px",
          letterSpacing: "1px", color: "var(--muted)",
        }}>
          no executions yet<span className="blink"> █</span>
        </div>
      ) : execs.map((ex, i) => (
        <div key={ex.id} style={{
          display: "grid", gridTemplateColumns: "64px 1fr 110px 90px 80px",
          padding: "9px 16px",
          borderBottom: i < execs.length - 1 ? "1px solid var(--border)" : "none",
          background: i % 2 === 0 ? "var(--surface)" : "rgba(7,7,15,0.6)",
          borderLeft: `2px solid ${SC[ex.status] || "var(--border)"}`,
        }}>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "var(--purple2)" }}>#{ex.id}</span>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "#fff" }}>{ex.workflowName}</span>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)" }}>
            {new Date(ex.startedAt).toLocaleTimeString("en-US", { hour12: false })}
          </span>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)" }}>
            {ex.duration ? `${ex.duration}ms` : "—"}
          </span>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "1px", color: SC[ex.status] || "var(--muted)", textTransform: "uppercase" }}>
            {ex.status}
          </span>
        </div>
      ))}
    </div>
  );
}
