"use client";
import { useEffect, useState } from "react";

type Status = "online" | "offline" | "checking";
interface Svc { name: string; label: string; port: number; status: Status; accent: string; detail: string; }

const ACCENT_MAP: Record<string, string> = {
  cyan:    "var(--cyan)",
  purple2: "var(--purple2)",
  orange:  "var(--orange)",
  green:   "var(--green)",
  pink:    "var(--pink)",
};
const SC: Record<Status, string> = { online: "var(--green)", offline: "var(--pink)", checking: "var(--orange)" };

const DASHBOARD: Svc = { name: "dashboard", label: "DASHBOARD", port: 3000,
  status: "online", accent: "var(--green)", detail: "this interface" };

export default function ServiceGrid() {
  const [svcs, setSvcs] = useState<Svc[]>([DASHBOARD]);

  useEffect(() => {
    Promise.all([
      fetch("/api/config").then(r => r.json()),
      fetch("/api/services").then(r => r.json()),
    ]).then(([cfg, status]: [{ services: { name: string; label: string; port: number; detail: string; accent: string }[] }, Record<string, boolean>]) => {
      const configured: Svc[] = (cfg.services || []).map(s => ({
        name:   s.name,
        label:  s.label,
        port:   s.port,
        detail: s.detail,
        accent: ACCENT_MAP[s.accent] || "var(--cyan)",
        status: status[s.name] === true ? "online" : status[s.name] === false ? "offline" : "checking",
      }));
      setSvcs([...configured, DASHBOARD]);
    }).catch(() => {});
  }, []);

  return (
    <div style={{ border: "1px solid var(--border)" }}>
      <div style={{
        padding: "10px 16px", borderBottom: "1px solid var(--border)",
        background: "rgba(124,58,237,0.08)",
        fontFamily: "var(--font-share-tech)", fontSize: "12px",
        letterSpacing: "2px", color: "var(--purple2)",
      }}>// SERVICES</div>
      {svcs.map((s, i) => (
        <div key={s.name} style={{
          display: "flex", alignItems: "center", gap: "14px",
          padding: "13px 16px",
          borderBottom: i < svcs.length - 1 ? "1px solid var(--border)" : "none",
          background: "var(--surface)",
          borderLeft: `2px solid ${s.accent}`,
        }}>
          <div className="pulse-dot" style={{
            width: "6px", height: "6px", flexShrink: 0,
            background: SC[s.status], boxShadow: `0 0 8px ${SC[s.status]}`,
          }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "14px", letterSpacing: "1px", color: "#fff" }}>{s.label}</div>
            <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)" }}>{s.detail} · :{s.port}</div>
          </div>
          <div style={{
            fontFamily: "var(--font-share-tech)", fontSize: "12px",
            letterSpacing: "2px", color: SC[s.status], textTransform: "uppercase",
          }}>{s.status}</div>
        </div>
      ))}
    </div>
  );
}
