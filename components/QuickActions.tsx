"use client";
import { useState } from "react";

const ACTIONS = [
  { id: "ping",     label: "PING TEST",     desc: "Connectivity check",         accent: "var(--cyan)" },
  { id: "tg-test",  label: "TELEGRAM TEST", desc: "Send a test message",        accent: "var(--purple2)" },
  { id: "llm-test", label: "LLM PING",      desc: "Ping the LLM adapter",         accent: "var(--orange)" },
];

export default function QuickActions() {
  const [running, setRunning] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, string>>({});

  const run = async (id: string) => {
    setRunning(id);
    setResults(p => ({ ...p, [id]: "running..." }));
    try {
      const r = await fetch(`/api/actions/${id}`, { method: "POST" });
      const d = await r.json();
      setResults(p => ({ ...p, [id]: d.result || "ok" }));
    } catch {
      setResults(p => ({ ...p, [id]: "error" }));
    } finally {
      setRunning(null);
    }
  };

  return (
    <div style={{ border: "1px solid var(--border)" }}>
      <div style={{
        padding: "10px 16px", borderBottom: "1px solid var(--border)",
        background: "rgba(124,58,237,0.08)",
        fontFamily: "var(--font-share-tech)", fontSize: "12px",
        letterSpacing: "2px", color: "var(--purple2)",
      }}>// QUICK_ACTIONS</div>
      {ACTIONS.map((a, i) => (
        <div key={a.id} style={{
          padding: "14px 16px",
          borderBottom: i < ACTIONS.length - 1 ? "1px solid var(--border)" : "none",
          background: "var(--surface)",
        }}>
          <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", letterSpacing: "1px", color: "#fff", marginBottom: "3px" }}>{a.label}</div>
          <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)", marginBottom: "8px" }}>{a.desc}</div>
          {results[a.id] && (
            <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: a.accent, marginBottom: "8px", opacity: 0.85 }}>
              › {results[a.id]}
            </div>
          )}
          <button onClick={() => run(a.id)} disabled={running === a.id} style={{
            fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "2px",
            color: running === a.id ? "var(--muted)" : "#000",
            background: running === a.id ? "transparent" : a.accent,
            border: `1px solid ${a.accent}`,
            padding: "4px 12px", cursor: running === a.id ? "default" : "pointer",
          }}>
            {running === a.id ? "RUNNING..." : "RUN →"}
          </button>
        </div>
      ))}
    </div>
  );
}
