import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Latihan EPS-TOPIK";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(145deg, #0f766e 0%, #0f172a 55%, #042f2e 100%)",
          color: "#ecfeff",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, textTransform: "uppercase", opacity: 0.85 }}>
          Persiapan bahasa Korea
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, maxWidth: 900 }}>
            Latihan EPS-TOPIK
          </div>
          <div style={{ fontSize: 32, opacity: 0.9, maxWidth: 860 }}>
            Platform mandiri untuk calon pekerja Indonesia — membaca & mendengar.
          </div>
        </div>
        <div style={{ fontSize: 24, opacity: 0.75 }}>Bukan situs resmi HRD Korea</div>
      </div>
    ),
    { ...size },
  );
}
