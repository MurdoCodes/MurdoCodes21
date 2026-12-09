import { ImageResponse } from "next/og";

// Link preview for LinkedIn, Slack, X and messaging apps.
export const alt = "Lidel Kim B. Daddie — AI-first Full Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#12141A",
          color: "#F2F0EA",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* contour lines, echoing the site's background */}
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M -50 ${420 + i * 46} C 250 ${330 + i * 40}, 520 ${520 + i * 30}, 820 ${400 + i * 38} S 1150 ${330 + i * 44}, 1260 ${380 + i * 40}`}
              stroke="rgba(242,240,234,0.07)"
              strokeWidth="2"
              fill="none"
            />
          ))}
        </svg>

        <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 700 }}>
          Murdo<span style={{ color: "#FF6B35" }}>Codes</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, color: "#FF6B35", fontSize: 24, letterSpacing: 4 }}>
            <div style={{ width: 44, height: 2, background: "#FF6B35" }} />
            AI-FIRST FULL STACK DEVELOPER
          </div>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.02, marginTop: 26, letterSpacing: -2 }}>
            Lidel Kim B. Daddie
          </div>
          <div style={{ fontSize: 34, color: "#8A8D95", marginTop: 22, lineHeight: 1.35, maxWidth: 900 }}>
            10+ years shipping software — now AI-powered SaaS, automation platforms and mobile apps.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, color: "#DCE8EE" }}>
          <div style={{ width: 12, height: 12, borderRadius: 6, background: "#FF6B35" }} />
          Currently training in AI engineering
        </div>
      </div>
    ),
    size,
  );
}
