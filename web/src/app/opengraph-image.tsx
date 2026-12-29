import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { SHARE_IMAGE_ALT, SHARE_IMAGE_SIZE } from "@/shared/lib/page-metadata";

export const alt = SHARE_IMAGE_ALT;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

const logo = await readFile(join(process.cwd(), "src/app/icon.svg"), "base64");

// The image renderer does not read the theme variables: these repeat globals.css.
export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 48,
        width: "100%",
        height: "100%",
        padding: 80,
        background: "#eef4ff",
        borderBottom: "24px solid #1d4ed8",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${logo}`} width={144} height={144} alt="" />
        <div style={{ fontSize: 96, color: "#0f1b2d" }}>Rumo</div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 68,
          lineHeight: 1.2,
          color: "#0b1b5c",
        }}
      >
        <div>Veja o quanto seu currículo</div>
        <div>atende à vaga,</div>
        <div>requisito por requisito</div>
      </div>
    </div>,
    size,
  );
}
