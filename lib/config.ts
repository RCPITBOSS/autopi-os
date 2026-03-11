export interface ServiceConfig {
  name:       string;
  label:      string;
  port:       number;
  detail:     string;
  accent:     "cyan" | "purple2" | "orange" | "green" | "pink";
  healthUrl?: string;
}

export interface AutoPiConfig {
  subtitle:     string;
  n8nUrl:       string;
  llmAdapterUrl: string;
  llmModel:     string;
  services:     ServiceConfig[];
}

// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require("../autopi.config") as AutoPiConfig;
export default config;
