import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The Tabby app icon: a pink rounded square with a cream folder tab holding a lowercase "t" in Caprasimo.
// Drawn in proportion to `px`, so the favicon and the Apple touch icon share one design.
const PINK = "#F7C6D2";
const CREAM = "#FBF6EC";
const INK = "#1B1A17";

const font = readFile(join(process.cwd(), "src/assets/fonts/Caprasimo-Regular.ttf"));

export async function brandIcon(px: number, { rounded }: { rounded: boolean }) {
  const u = px / 32;                          // 1 unit = 1px at favicon size
  const line = Math.max(1.5, 1.6 * u);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
                    background: PINK, borderRadius: rounded ? 7 * u : 0 }}>
        <div style={{ position: "relative", display: "flex", width: 24 * u, height: 22 * u, marginTop: 2 * u }}>
          {/* the folder tab */}
          <div style={{ position: "absolute", top: 0, left: 0, width: 11 * u, height: 5 * u, background: CREAM,
                        border: `${line}px solid ${INK}`, borderBottom: "none",
                        borderRadius: `${2 * u}px ${2 * u}px 0 0` }} />
          {/* the folder body with the "t" */}
          <div style={{ position: "absolute", top: 4 * u, left: 0, width: 24 * u, height: 18 * u, background: CREAM,
                        border: `${line}px solid ${INK}`, borderRadius: `0 ${3 * u}px ${3 * u}px ${3 * u}px`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontFamily: "Caprasimo", fontSize: 19 * u, lineHeight: 1, color: INK, paddingBottom: 2 * u }}>
            t
          </div>
        </div>
      </div>
    ),
    { width: px, height: px, fonts: [{ name: "Caprasimo", data: await font, weight: 400, style: "normal" }] },
  );
}
