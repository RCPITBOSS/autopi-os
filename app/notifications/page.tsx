"use client";

import { useEffect, useState, useCallback } from "react";
import type { Notification } from "../api/notifications/route";

const MONO = { fontFamily: "var(--font-share-tech)" };
const SECTION = { ...MONO, fontSize: "12px", letterSpacing: "2px", color: "var(--purple2)" };

const STATUS_COLOR: Record<string, string> = {
  success: "var(--green)",
  error:   "var(--pink)",
  warning: "var(--orange)",
  info:    "var(--cyan)",
};

const TYPE_COLOR: Record<string, string> = {
  workflow: "var(--purple2)",
  telegram: "var(--cyan)",
  system:   "var(--orange)",
};

const TYPE_LABEL: Record<string, string> = {
  workflow: "WORKFLOW",
  telegram: "TELEGRAM",
  system:   "SYSTEM",
};

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type FilterType = "all" | "workflow" | "telegram" | "system";

export default function NotificationsPage() {
  const [items, setItems]   = useState<Notification[]>([]);
  const [filter, setFilter] = useState<FilterType>("all");
  const [loading, setLoading] = useState(true);
  const [lastFetch, setLastFetch] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications");
      if (r.ok) {
        setItems(await r.json());
        setLastFetch(new Date());
      }
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [load]);

  const counts: Record<FilterType, number> = {
    all:      items.length,
    workflow: items.filter(i => i.type === "workflow").length,
    telegram: items.filter(i => i.type === "telegram").length,
    system:   items.filter(i => i.type === "system").length,
  };

  const visible = filter === "all" ? items : items.filter(i => i.type === filter);

  const TABS: { key: FilterType; label: string }[] = [
    { key: "all",      label: "ALL" },
    { key: "workflow", label: "WORKFLOWS" },
    { key: "telegram", label: "TELEGRAM" },
    { key: "system",   label: "SYSTEM" },
  ];

  return (
    <div style={{ padding: "32px", minHeight: "calc(100vh - 56px)" }}>
      {/* Header */}
      <div style={{ marginBottom: "28px" }}>
        <div style={{ ...SECTION, opacity: 0.6, marginBottom: "6px" }}>// EVENT_FEED</div>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <h1 style={{
            fontFamily: "var(--font-bebas)", fontSize: "40px",
            letterSpacing: "2px", color: "#fff", lineHeight: 1, margin: 0,
          }}>
            NOTIFICATIONS
          </h1>
          <span style={{ ...MONO, fontSize: "12px", color: "var(--muted)", marginBottom: "4px" }}>
            {lastFetch ? `last updated ${timeAgo(lastFetch.toISOString())}` : "loading..."}
          </span>
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{
        display: "flex", gap: "0", marginBottom: "24px",
        border: "1px solid var(--border)",
      }}>
        {TABS.map(tab => {
          const active = filter === tab.key;
          const count  = counts[tab.key];
          return (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              style={{
                flex: 1,
                padding: "10px 16px",
                background: active ? "rgba(124,58,237,0.15)" : "var(--surface)",
                border: "none",
                borderRight: "1px solid var(--border)",
                borderBottom: active ? "2px solid var(--purple)" : "2px solid transparent",
                cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
              }}
            >
              <span style={{ ...MONO, fontSize: "12px", letterSpacing: "2px",
                color: active ? "#fff" : "var(--muted)" }}>
                {tab.label}
              </span>
              {count > 0 && (
                <span style={{
                  ...MONO, fontSize: "11px",
                  background: active ? "var(--purple)" : "rgba(120,80,255,0.2)",
                  color: active ? "#fff" : "var(--purple2)",
                  padding: "1px 6px",
                  minWidth: "20px", textAlign: "center",
                }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Notification list */}
      {loading ? (
        <div style={{ ...SECTION, opacity: 0.4, padding: "24px 0" }}>// LOADING...</div>
      ) : visible.length === 0 ? (
        <div style={{
          border: "1px solid var(--border)", background: "var(--surface)",
          padding: "32px", textAlign: "center",
          ...MONO, fontSize: "13px", color: "var(--muted)",
        }}>
          no events in this category
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
          {visible.map((item, i) => {
            const statusColor = STATUS_COLOR[item.status] || "var(--muted)";
            const typeColor   = TYPE_COLOR[item.type]   || "var(--muted)";
            const isLast = i === visible.length - 1;
            return (
              <div
                key={item.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: "4px 1fr auto",
                  background: "var(--surface)",
                  borderLeft: "1px solid var(--border)",
                  borderRight: "1px solid var(--border)",
                  borderTop: "1px solid var(--border)",
                  borderBottom: isLast ? "1px solid var(--border)" : "none",
                }}
              >
                {/* Status bar */}
                <div style={{ background: statusColor, opacity: 0.7 }} />

                {/* Content */}
                <div style={{ padding: "14px 16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "6px" }}>
                    <span style={{
                      ...MONO, fontSize: "10px", letterSpacing: "2px",
                      color: typeColor,
                      background: `${typeColor}18`,
                      padding: "2px 7px",
                    }}>
                      {TYPE_LABEL[item.type] || item.type.toUpperCase()}
                    </span>
                    <span style={{ ...MONO, fontSize: "13px", color: "#fff", letterSpacing: "0.5px" }}>
                      {item.title}
                    </span>
                    {item.status === "error" && (
                      <span style={{
                        ...MONO, fontSize: "10px", letterSpacing: "2px",
                        color: "var(--pink)", background: "rgba(236,72,153,0.12)",
                        padding: "2px 7px",
                      }}>ERROR</span>
                    )}
                  </div>
                  <div style={{ ...MONO, fontSize: "12px", color: "var(--muted)" }}>
                    {item.detail}
                  </div>
                  {item.meta?.execId && (
                    <a
                      href={`/tasks/${item.meta.execId}`}
                      style={{
                        ...MONO, fontSize: "11px", letterSpacing: "1px",
                        color: "var(--purple2)", marginTop: "6px", display: "inline-block",
                        opacity: 0.7,
                      }}
                    >
                      VIEW EXECUTION →
                    </a>
                  )}
                </div>

                {/* Timestamp */}
                <div style={{
                  padding: "14px 16px", display: "flex", alignItems: "flex-start",
                  ...MONO, fontSize: "11px", color: "var(--muted)",
                  whiteSpace: "nowrap",
                }}>
                  {timeAgo(item.ts)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
