/**
 * AutoPi Dashboard Configuration
 * Edit this file to customise your dashboard.
 * After changes: npm run build && sudo systemctl restart autopi-dashboard
 *
 * @type {import('./lib/config').AutoPiConfig}
 */
const config = {
  /** Shown in the nav bar next to the logo */
  subtitle: process.env.DASHBOARD_SUBTITLE || "your-pi.local",

  /** URL of your n8n instance — must be reachable from the Pi */
  n8nUrl: process.env.N8N_URL || "http://localhost:5678",

  /** OpenAI-compatible LLM adapter (Hailo adapter, Ollama, LM Studio…)
   *  Set LLM_ADAPTER_URL="" in .env.local to disable LLM features */
  llmAdapterUrl: process.env.LLM_ADAPTER_URL || "http://127.0.0.1:11435",

  /** Model name passed to your LLM adapter */
  llmModel: process.env.LLM_MODEL || "llama3.2:3b",

  /**
   * Services shown in the Services panel on the dashboard.
   * The dashboard itself is always listed as online automatically.
   *
   * Fields:
   *   name      — key returned by /api/services (must be unique)
   *   label     — display label in the UI
   *   port      — shown as subtitle; also used as fallback health-check port
   *   detail    — one-line description shown in the UI
   *   accent    — colour: "cyan" | "purple2" | "orange" | "green" | "pink"
   *   healthUrl — (optional) override the default health-check URL
   */
  services: [
    {
      name:    "n8n",
      label:   "N8N",
      port:    5678,
      detail:  "workflow engine",
      accent:  "cyan",
    },
    {
      name:    "llm-adapter",
      label:   "LLM ADAPTER",
      port:    11435,
      detail:  "openai-compat api",
      accent:  "orange",
    },
    // Add more services here, e.g.:
    // { name: "hailo-ollama", label: "HAILO OLLAMA", port: 8000,
    //   detail: "npu inference", accent: "purple2",
    //   healthUrl: process.env.HAILO_URL || "http://127.0.0.1:8000" },
  ],
};

module.exports = config;
