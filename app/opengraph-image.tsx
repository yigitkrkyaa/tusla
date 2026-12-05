import { ImageResponse } from "next/og";
import { APP_NAME, APP_TAGLINE } from "@/lib/config";

export const alt = `${APP_NAME} – ${APP_TAGLINE}`;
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
          justifyContent: "center",
          padding: 80,
          background: "#1f2228",
          color: "#e8e6e3",
          fontFamily: "monospace",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 18,
              background: "#e2b714",
              color: "#1f2228",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 64,
              fontWeight: 700,
            }}
          >
            T
          </div>
          <div style={{ fontSize: 96, fontWeight: 700 }}>{APP_NAME}</div>
        </div>
        <div style={{ fontSize: 48, marginTop: 40, color: "#e2b714" }}>{APP_TAGLINE}</div>
        <div style={{ fontSize: 34, marginTop: 30, color: "#6e7681" }}>ılık · İstanbul · ağaç · şöyle · güzel</div>
      </div>
    ),
    size,
  );
}
