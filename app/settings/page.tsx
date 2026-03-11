"use client";
import { useEffect, useState } from "react";

const SECTION = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--purple2)",
};
const LABEL: React.CSSProperties = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--muted)",
  display: "block", marginBottom: "6px",
};
const INPUT: React.CSSProperties = {
  width: "100%", background: "rgba(0,0,0,0.4)",
  border: "1px solid var(--border)", padding: "9px 12px",
  fontFamily: "var(--font-share-tech)", fontSize: "13px",
  color: "#fff", outline: "none",
};
const VALUE: React.CSSProperties = {
  fontFamily: "var(--font-share-tech)", fontSize: "13px",
  color: "var(--cyan)", padding: "9px 12px",
  background: "rgba(0,229,255,0.04)", border: "1px solid var(--border)",
  display: "block", width: "100%", wordBreak: "break-all",
};

interface ServiceInfo { name: string; status: boolean; url: string; }

export default function SettingsPage() {
  const [services, setServices] = useState<ServiceInfo[]>([]);
  const [tgMsg, setTgMsg] = useState("");
  const [tgStatus, setTgStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/services")
      .then(r => r.json())
      .then((d: Record<string, boolean>) => {
        setServices([
          { name: "n8n",          status: d["n8n"],          url: process.env.N8N_URL ?? "http://localhost:5678" },
          { name: "hailo-ollama", status: d["hailo-ollama"], url: process.env.HAILO_URL ?? "http://127.0.0.1:8000" },
          { name: "adapter",      status: d["adapter"],      url: process.env.LLM_ADAPTER_URL ?? "http://127.0.0.1:11435" },
        ]);
      })
      .catch(() => {});
  }, []);

  const sendTgTest = async () => {
    if (!tgMsg.trim()) return;
    setSaving(true);
    setTgStatus("");
    const r = await fetch("/api/tasks/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: "telegram-send", inputs: { message: tgMsg } }),
    });
    const d = await r.json();
    setTgStatus(d.output || d.error || "done");
    setSaving(false);
  };

  const ENV_INFO = [
    { label: "TELEGRAM_BOT_TOKEN", value: "8584139072:AAHU••••••••" },
    { label: "TELEGRAM_CHAT_ID",   value: process.env.TELEGRAM_CHAT_ID ?? "(not set)" },
    { label: "N8N_API_KEY",        value: "eyJhbGci••••••••" },
    { label: "N8N_URL",            value: process.env.N8N_URL ?? "(not set)" },
    { label: "LLM_MODEL",          value: process.env.LLM_MODEL ?? "(not set)" },
    { label: "LLM_ADAPTER_URL",    value: process.env.LLM_ADAPTER_URL ?? "(not set)" },
  ];

  const INFRA = [
    { label: "HOSTNAME",      value: process.env.HOSTNAME ?? "your-pi.local" },
    
    { label: "HARDWARE",      value: "Raspberry Pi 5 (8GB) + Hailo-10H NPU" },
    { label: "DASHBOARD",     value: "Next.js 16 · port 3000" },
    { label: "N8N",           value: "v2.10.4 · Docker · port 5678" },
    { label: "LLM ADAPTER",   value: "uvicorn · port 11435" },
  ];

  return (
    <div style={{ padding: "32px", minHeight: "calc(100vh - 56px)" }}>
      <div style={{ marginBottom: "28px" }}>
        <div style={{ ...SECTION, opacity: 0.6, marginBottom: "6px" }}>// CONFIGURATION</div>
        <h1 style={{ fontFamily: "var(--font-bebas)", fontSize: "40px", letterSpacing: "2px", color: "#fff", lineHeight: 1 }}>
          SETTINGS
        </h1>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>

        {/* Service status */}
        <div style={{ border: "1px solid var(--border)" }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // SERVICE_STATUS
          </div>
          {services.length === 0 ? (
            <div style={{ padding: "16px", fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "var(--muted)", background: "var(--surface)" }}>
              checking...
            </div>
          ) : services.map((s, i) => (
            <div key={s.name} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "12px 16px",
              borderBottom: i < services.length - 1 ? "1px solid var(--border)" : "none",
              background: "var(--surface)",
            }}>
              <div>
                <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "14px", letterSpacing: "1px", color: "#fff", marginBottom: "2px" }}>
                  {s.name.toUpperCase()}
                </div>
                <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", color: "var(--muted)" }}>{s.url}</div>
              </div>
              <div style={{
                fontFamily: "var(--font-share-tech)", fontSize: "12px",
                letterSpacing: "2px",
                color: s.status ? "var(--green)" : "var(--pink)",
              }}>
                {s.status ? "● ONLINE" : "○ OFFLINE"}
              </div>
            </div>
          ))}
        </div>

        {/* Telegram test */}
        <div style={{ border: "1px solid var(--border)" }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // TELEGRAM_TEST
          </div>
          <div style={{ padding: "16px", background: "var(--surface)" }}>
            <label style={LABEL}>TEST MESSAGE</label>
            <textarea
              rows={3}
              placeholder="Type a test message to send via Telegram..."
              value={tgMsg}
              onChange={e => setTgMsg(e.target.value)}
              style={{ ...INPUT, resize: "vertical", marginBottom: "12px", minHeight: "72px" }}
            />
            {tgStatus && (
              <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "var(--green)", marginBottom: "10px" }}>
                › {tgStatus}
              </div>
            )}
            <button onClick={sendTgTest} disabled={saving} style={{
              fontFamily: "var(--font-share-tech)", fontSize: "12px",
              letterSpacing: "2px", color: saving ? "var(--muted)" : "#000",
              background: saving ? "transparent" : "var(--purple2)",
              border: "1px solid var(--purple2)",
              padding: "8px 20px", cursor: saving ? "default" : "pointer",
            }}>
              {saving ? "SENDING..." : "SEND TEST →"}
            </button>
          </div>
        </div>

        {/* Environment */}
        <div style={{ border: "1px solid var(--border)" }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // ENVIRONMENT
          </div>
          {ENV_INFO.map((row, i) => (
            <div key={row.label} style={{
              padding: "10px 16px",
              borderBottom: i < ENV_INFO.length - 1 ? "1px solid var(--border)" : "none",
              background: "var(--surface)",
            }}>
              <div style={LABEL}>{row.label}</div>
              <span style={VALUE}>{row.value}</span>
            </div>
          ))}
        </div>

        {/* Infrastructure */}
        <div style={{ border: "1px solid var(--border)" }}>
          <div style={{ ...SECTION, padding: "10px 16px", borderBottom: "1px solid var(--border)", background: "rgba(124,58,237,0.08)" }}>
            // INFRASTRUCTURE
          </div>
          {INFRA.map((row, i) => (
            <div key={row.label} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 16px",
              borderBottom: i < INFRA.length - 1 ? "1px solid var(--border)" : "none",
              background: "var(--surface)",
            }}>
              <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "1px", color: "var(--muted)", flexShrink: 0 }}>
                {row.label}
              </span>
              <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "#fff", textAlign: "right", maxWidth: "55%" }}>
                {row.value}
              </span>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
