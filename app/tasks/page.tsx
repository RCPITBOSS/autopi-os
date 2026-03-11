"use client";
import { useState, useRef } from "react";

interface TaskDef {
  id: string;
  label: string;
  description: string;
  inputs: { key: string; label: string; placeholder: string; type?: string }[];
  accent: string;
  streaming?: boolean;
}

const TASKS: TaskDef[] = [
  {
    id:          "llm-prompt",
    label:       "RUN LLM PROMPT",
    description: "Send a prompt to qwen2.5-instruct:1.5b on the Hailo NPU. Response streams token by token.",
    accent:      "var(--cyan)",
    streaming:   true,
    inputs: [
      { key: "prompt",     label: "PROMPT",     placeholder: "Enter your prompt...", type: "textarea" },
      { key: "max_tokens", label: "MAX TOKENS", placeholder: "256" },
    ],
  },
  {
    id:          "telegram-send",
    label:       "SEND TELEGRAM MESSAGE",
    description: "Push a message directly to your Telegram account.",
    accent:      "var(--purple2)",
    inputs: [
      { key: "message", label: "MESSAGE", placeholder: "Type your message...", type: "textarea" },
    ],
  },
  {
    id:          "system-report",
    label:       "SYSTEM REPORT",
    description: "Generate a snapshot of system health and return it as text.",
    accent:      "var(--green)",
    inputs:      [],
  },
  {
    id:          "n8n-trigger",
    label:       "TRIGGER N8N WORKFLOW",
    description: "Run any n8n workflow by ID.",
    accent:      "var(--orange)",
    inputs: [
      { key: "workflowId", label: "WORKFLOW ID", placeholder: "e.g. bJUHAqr4BBJhjQkD" },
    ],
  },
];

const SECTION: React.CSSProperties = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--purple2)",
};
const LABEL: React.CSSProperties = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--muted)", marginBottom: "6px", display: "block",
};
const INPUT_STYLE: React.CSSProperties = {
  width: "100%", background: "rgba(0,0,0,0.4)",
  border: "1px solid var(--border)", padding: "10px 12px",
  fontFamily: "var(--font-share-tech)", fontSize: "13px",
  color: "#fff", outline: "none",
};

type RunState = "idle" | "running" | "done" | "error";

function TerminalOutput({
  output, state, taskId, startedAt,
}: { output: string; state: RunState; taskId: string; startedAt: Date | null }) {
  const outputRef = useRef<HTMLPreElement>(null);

  const copy = () => {
    navigator.clipboard.writeText(output).catch(() => {});
  };

  const statusColor =
    state === "error"   ? "var(--pink)"  :
    state === "done"    ? "var(--green)" :
    state === "running" ? "var(--cyan)"  : "var(--muted)";

  const statusLabel =
    state === "error"   ? "ERROR"   :
    state === "done"    ? "DONE"    :
    state === "running" ? "RUNNING" : "IDLE";

  return (
    <div style={{ background: "#020205", border: "1px solid var(--border)", marginBottom: "14px" }}>
      {/* Terminal title bar */}
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "7px 12px", borderBottom: "1px solid var(--border)",
        background: "rgba(7,7,15,0.8)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: "5px", height: "5px", background: statusColor, boxShadow: `0 0 6px ${statusColor}` }} />
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "11px", letterSpacing: "2px", color: "var(--muted)" }}>
            // {taskId.toUpperCase().replace(/-/g, "_")}
          </span>
          <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "11px", letterSpacing: "2px", color: statusColor }}>
            [{statusLabel}]
          </span>
          {startedAt && (
            <span style={{ fontFamily: "var(--font-share-tech)", fontSize: "11px", color: "var(--muted)", opacity: 0.5 }}>
              {startedAt.toLocaleTimeString("en-US", { hour12: false })}
            </span>
          )}
        </div>
        {output && (
          <button
            onClick={copy}
            style={{
              fontFamily: "var(--font-share-tech)", fontSize: "10px", letterSpacing: "2px",
              color: "var(--muted)", background: "transparent", border: "1px solid var(--border)",
              padding: "3px 8px", cursor: "pointer",
            }}
          >
            COPY
          </button>
        )}
      </div>

      {/* Output body */}
      <pre
        ref={outputRef}
        style={{
          padding: "12px 14px", margin: 0,
          fontFamily: "var(--font-share-tech)", fontSize: "13px",
          color: state === "error" ? "var(--pink)" : "var(--text)",
          whiteSpace: "pre-wrap", wordBreak: "break-word",
          lineHeight: 1.6, maxHeight: "280px", overflowY: "auto",
          minHeight: "48px",
        }}
      >
        {output || (state === "running" ? "" : "no output")}
        {state === "running" && (
          <span className="blink" style={{ color: "var(--cyan)", marginLeft: "1px" }}>█</span>
        )}
      </pre>
    </div>
  );
}

function TaskCard({ task }: { task: TaskDef }) {
  const [values, setValues]       = useState<Record<string, string>>({});
  const [state, setState]         = useState<RunState>("idle");
  const [output, setOutput]       = useState<string>("");
  const [startedAt, setStartedAt] = useState<Date | null>(null);
  const outputRef = useRef<string>("");

  const set = (k: string, v: string) => setValues(p => ({ ...p, [k]: v }));

  const run = async () => {
    setState("running");
    setOutput("");
    outputRef.current = "";
    setStartedAt(new Date());

    try {
      if (task.streaming) {
        const r = await fetch("/api/tasks/stream", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, inputs: values }),
        });
        if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);

        const reader  = r.body.getReader();
        const decoder = new TextDecoder();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          outputRef.current += decoder.decode(value, { stream: true });
          setOutput(outputRef.current);
        }
        setState("done");
      } else {
        const r = await fetch("/api/tasks/run", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ taskId: task.id, inputs: values }),
        });
        const d = await r.json();
        setOutput(d.output || d.error || "done");
        setState(d.error ? "error" : "done");
      }
    } catch (e) {
      setOutput(String(e));
      setState("error");
    }
  };

  const showOutput = state !== "idle";

  return (
    <div style={{ border: "1px solid var(--border)", borderTop: `2px solid ${task.accent}` }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", background: "var(--surface)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <div style={{ fontFamily: "var(--font-bebas)", fontSize: "20px", letterSpacing: "1px", color: "#fff" }}>
            {task.label}
          </div>
          {task.streaming && (
            <span style={{
              fontFamily: "var(--font-share-tech)", fontSize: "10px", letterSpacing: "2px",
              color: "var(--cyan)", background: "rgba(0,229,255,0.08)",
              padding: "2px 6px",
            }}>STREAM</span>
          )}
        </div>
        <div style={{ fontFamily: "var(--font-share-tech)", fontSize: "13px", color: "var(--muted)", lineHeight: 1.5 }}>
          {task.description}
        </div>
      </div>

      <div style={{ padding: "16px 20px", background: "rgba(4,4,8,0.6)" }}>
        {task.inputs.map(inp => (
          <div key={inp.key} style={{ marginBottom: "14px" }}>
            <label style={LABEL}>{inp.label}</label>
            {inp.type === "textarea" ? (
              <textarea
                rows={3}
                placeholder={inp.placeholder}
                value={values[inp.key] || ""}
                onChange={e => set(inp.key, e.target.value)}
                style={{ ...INPUT_STYLE, resize: "vertical", minHeight: "72px" }}
              />
            ) : (
              <input
                type="text"
                placeholder={inp.placeholder}
                value={values[inp.key] || ""}
                onChange={e => set(inp.key, e.target.value)}
                style={INPUT_STYLE}
              />
            )}
          </div>
        ))}

        {showOutput && (
          <TerminalOutput
            output={output}
            state={state}
            taskId={task.id}
            startedAt={startedAt}
          />
        )}

        <button
          onClick={run}
          disabled={state === "running"}
          style={{
            fontFamily: "var(--font-share-tech)", fontSize: "12px", letterSpacing: "2px",
            color: state === "running" ? "var(--muted)" : "#000",
            background: state === "running" ? "transparent" : task.accent,
            border: `1px solid ${task.accent}`,
            padding: "8px 20px",
            cursor: state === "running" ? "default" : "pointer",
          }}
        >
          {state === "running" ? "RUNNING..." : "RUN TASK →"}
        </button>
      </div>
    </div>
  );
}

const SECTION_STYLE: React.CSSProperties = {
  fontFamily: "var(--font-share-tech)", fontSize: "12px",
  letterSpacing: "2px", color: "var(--purple2)",
};

export default function TasksPage() {
  return (
    <div style={{ padding: "32px", minHeight: "calc(100vh - 56px)" }}>
      <div style={{ marginBottom: "28px" }}>
        <div style={{ ...SECTION_STYLE, opacity: 0.6, marginBottom: "6px" }}>// TASK_RUNNER</div>
        <h1 style={{ fontFamily: "var(--font-bebas)", fontSize: "40px", letterSpacing: "2px", color: "#fff", lineHeight: 1 }}>
          TASKS <span style={{ color: "var(--cyan)" }}>& ACTIONS</span>
        </h1>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        {TASKS.map(t => <TaskCard key={t.id} task={t} />)}
      </div>
    </div>
  );
}
