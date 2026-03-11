import type { Metadata } from "next";
import { Bebas_Neue, Share_Tech_Mono, Inter } from "next/font/google";
import Link from "next/link";
import NavLinks from "../components/NavLinks";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  variable: "--font-bebas",
  subsets: ["latin"],
  display: "swap",
});

const shareTechMono = Share_Tech_Mono({
  weight: "400",
  variable: "--font-share-tech",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  weight: ["300", "400", "500"],
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "AUTOPI",
  description: "Self-hosted Pi automation dashboard",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${bebasNeue.variable} ${shareTechMono.variable} ${inter.variable}`}>
        <nav style={{
          position: "fixed", top: 0, left: 0, right: 0, zIndex: 50,
          height: "56px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 32px",
          background: "rgba(4,4,8,0.96)",
          borderBottom: "1px solid var(--border)",
          backdropFilter: "blur(20px)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{
              fontFamily: "var(--font-bebas)", fontSize: "22px",
              letterSpacing: "3px", color: "#fff",
            }}>
              AUTO<span style={{ color: "var(--cyan)" }}>PI</span>
            </span>
            <span style={{
              fontFamily: "var(--font-share-tech)", fontSize: "12px",
              letterSpacing: "2px", color: "var(--purple2)", opacity: 0.55,
            }}>
              // {process.env.DASHBOARD_SUBTITLE || "your-pi.local"}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "28px" }}>
            <NavLinks />
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <div className="pulse-dot" style={{
                width: "6px", height: "6px",
                background: "var(--green)",
                boxShadow: "0 0 8px var(--green)",
              }} />
              <span style={{
                fontFamily: "var(--font-share-tech)", fontSize: "12px",
                letterSpacing: "2px", color: "var(--green)",
              }}>ONLINE</span>
            </div>
          </div>
        </nav>

        <main style={{ paddingTop: "56px", minHeight: "100vh", background: "var(--bg)" }}>
          {children}
        </main>
      </body>
    </html>
  );
}
