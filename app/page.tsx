import SystemStatus from "@/components/SystemStatus";
import ServiceGrid from "@/components/ServiceGrid";
import QuickActions from "@/components/QuickActions";
import RecentExecutions from "@/components/RecentExecutions";

export default function DashboardPage() {
  return (
    <div className="bg-grid" style={{ minHeight: "calc(100vh - 56px)", padding: "32px" }}>

      <div style={{ marginBottom: "28px" }}>
        <div style={{
          fontFamily: "var(--font-share-tech)", fontSize: "13px",
          letterSpacing: "3px", color: "var(--purple2)", opacity: 0.6,
          marginBottom: "6px",
        }}>// SYSTEM_OVERVIEW</div>
        <h1 style={{
          fontFamily: "var(--font-bebas)", fontSize: "40px",
          letterSpacing: "2px", color: "#fff", lineHeight: 1,
        }}>
          AUTOMATION <span style={{ color: "var(--cyan)" }}>HUB</span>
        </h1>
      </div>

      <SystemStatus />

      <div style={{
        display: "grid", gridTemplateColumns: "1fr 300px",
        gap: "16px", marginTop: "16px",
      }}>
        <ServiceGrid />
        <QuickActions />
      </div>

      <RecentExecutions />

    </div>
  );
}
