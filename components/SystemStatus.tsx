"use client";
import { useEffect, useRef, useState } from "react";

interface Stats { cpu: number | null; mem: number | null; temp: number | null; uptime: string; }

const HISTORY_SIZE = 60;

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return <div style={{ height: "32px" }} />;
  const w = 160, h = 32;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 2) - 1;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  // Fill path: close below the line
  const fillPts = `0,${h} ` + pts + ` ${w},${h}`;
  return (
    <svg width={w} height={h} style={{ display: "block", overflow: "visible" }}>
      <polygon points={fillPts} fill={color} opacity={0.08} />
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" opacity={0.7} />
    </svg>
  );
}

function statColor(key: string, val: number | null): string {
  if (val == null) return "var(--muted)";
  if (key === "cpu")  return val > 80 ? "var(--pink)" : val > 60 ? "var(--orange)" : "var(--cyan)";
  if (key === "mem")  return val > 85 ? "var(--pink)" : val > 70 ? "var(--orange)" : "var(--purple2)";
  if (key === "temp") return val > 70 ? "var(--pink)" : val > 55 ? "var(--orange)" : "var(--green)";
  return "var(--green)";
}

export default function SystemStatus() {
  const [stats, setStats]   = useState<Stats | null>(null);
  const [live, setLive]     = useState(false);
  const history = useRef<{ cpu: number[]; mem: number[]; temp: number[] }>({
    cpu: [], mem: [], temp: [],
  });

  useEffect(() => {
    const src = new EventSource("/api/system/stream");
    src.onopen    = () => setLive(true);
    src.onerror   = () => setLive(false);
    src.onmessage = (e) => {
      const s: Stats = JSON.parse(e.data);
      setStats(s);
      const h = history.current;
      if (s.cpu  != null) { h.cpu  = [...h.cpu.slice(-(HISTORY_SIZE-1)),  s.cpu]; }
      if (s.mem  != null) { h.mem  = [...h.mem.slice(-(HISTORY_SIZE-1)),  s.mem]; }
      if (s.temp != null) { h.temp = [...h.temp.slice(-(HISTORY_SIZE-1)), s.temp]; }
    };
    return () => src.close();
  }, []);

  const COLS: { key: "cpu" | "mem" | "temp" | "uptime"; label: string; unit: string }[] = [
    { key: "cpu",    label: "CPU",    unit: "%" },
    { key: "mem",    label: "MEMORY", unit: "%" },
    { key: "temp",   label: "TEMP",   unit: "°C" },
    { key: "uptime", label: "UPTIME", unit: "" },
  ];

  return (
    <div>
      {/* Live indicator */}
      <div style={{
        display: "flex", alignItems: "center", gap: "7px", marginBottom: "8px",
      }}>
        <div style={{
          width: "5px", height: "5px",
          background: live ? "var(--green)" : "var(--muted)",
          boxShadow: live ? "0 0 6px var(--green)" : "none",
          animation: live ? "pulse-dot 2s ease-in-out infinite" : "none",
        }} />
        <span style={{
          fontFamily: "var(--font-share-tech)", fontSize: "11px",
          letterSpacing: "2px",
          color: live ? "var(--green)" : "var(--muted)",
        }}>
          {live ? "LIVE" : "CONNECTING..."}
        </span>
      </div>

      <div style={{
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)",
        gap: "1px", background: "var(--border)", border: "1px solid var(--border)",
      }}>
        {COLS.map(({ key, label, unit }) => {
          const raw   = stats?.[key] ?? null;
          const val   = raw != null ? String(raw) : "—";
          const color = key === "uptime" ? "var(--green)" : statColor(key, raw as number | null);
          const hist  = key !== "uptime" ? history.current[key as "cpu" | "mem" | "temp"] : [];
          const avg   = hist.length ? Math.round(hist.reduce((a, b) => a + b, 0) / hist.length) : null;
          const peak  = hist.length ? Math.max(...hist) : null;

          return (
            <div key={key} style={{ background: "var(--surface)", padding: "18px 20px" }}>
              <div style={{
                fontFamily: "var(--font-share-tech)", fontSize: "12px",
                letterSpacing: "2px", color: "var(--muted)", marginBottom: "4px",
              }}>{label}</div>

              <div style={{
                fontFamily: "var(--font-bebas)", fontSize: "40px",
                color, lineHeight: 1, marginBottom: "8px",
                textShadow: `0 0 16px ${color}55`,
              }}>
                {val}{val !== "—" && unit}
              </div>

              {key !== "uptime" ? (
                <>
                  <Sparkline data={hist} color={color} />
                  <div style={{
                    display: "flex", gap: "12px", marginTop: "4px",
                    fontFamily: "var(--font-share-tech)", fontSize: "11px", color: "var(--muted)",
                  }}>
                    {avg != null && <span>avg {avg}{unit}</span>}
                    {peak != null && <span>peak {peak}{unit}</span>}
                  </div>
                </>
              ) : (
                <div style={{
                  fontFamily: "var(--font-share-tech)", fontSize: "11px",
                  color: "var(--muted)", marginTop: "8px",
                }}>since last boot</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
