import { ImageResponse } from "next/og";

// The picture X, Facebook and text messages show for a shared link
// (1200x630). Used by the opengraph-image.js files in app/.
export const shareSize = { width: 1200, height: 630 };
export const shareContentType = "image/png";

const THEMES = {
  nightlane: { bg: "#0f172a", fg: "#f8fafc", muted: "#cbd5e1", accent: "#60a5fa" },
  steadyWake: { bg: "#e6d8b9", fg: "#2a1d12", muted: "#5b4530", accent: "#8a5a2b" },
};

export function shareCard({ eyebrow, title, subtitle, footer, theme = "nightlane" }) {
  const t = THEMES[theme] || THEMES.nightlane;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: t.bg,
          color: t.fg,
          padding: "64px 72px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, color: t.accent, fontWeight: 700 }}>{eyebrow}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 34, color: t.muted, marginTop: 24, lineHeight: 1.3 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: t.muted }}>{footer}</div>
      </div>
    ),
    shareSize
  );
}
