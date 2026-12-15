import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} | ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Brand card generated from verified brand text only.
export default async function OpenGraphImage() {
  const mark = await readFile(
    join(process.cwd(), "public/images/oro-logo-mark.png"),
  );
  const markSrc = `data:image/png;base64,${mark.toString("base64")}`;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 90,
        background: "linear-gradient(135deg,#071526 0%,#0B2545 100%)",
        color: "#F4F8FB",
      }}
    >
      <img src={markSrc} alt="" width={268} height={120} />
      <div style={{ fontSize: 96, fontWeight: 700, marginTop: 24 }}>
        {site.name}
      </div>
      <div style={{ fontSize: 44, marginTop: 24, color: "#19C6D0" }}>
        {site.tagline}
      </div>
      <div style={{ fontSize: 28, marginTop: 36, opacity: 0.75 }}>
        {site.location}
      </div>
    </div>,
    size,
  );
}
