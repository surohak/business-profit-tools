import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadShare } from "@/lib/server/db";
import { shareHeadline } from "@/lib/share-text";

export const alt = "Результат инструмента «Бизнес пА-новому»";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const share = await loadShare(id);
  const { eyebrow, big, line } = shareHeadline(share);

  const [serif, sans] = await Promise.all([
    readFile(join(process.cwd(), "assets/fonts/Cormorant-Bold.ttf")),
    readFile(join(process.cwd(), "assets/fonts/Inter-Medium.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "radial-gradient(900px 500px at 90% 0%, rgba(255,139,36,0.28), #1A140F 70%)",
          color: "#F9EFE1",
          fontFamily: "Inter",
        }}
      >
        <div style={{ display: "flex", fontFamily: "Cormorant", fontSize: 34, letterSpacing: 2 }}>
          БИЗНЕС&nbsp;<span style={{ color: "#FF8B24" }}>ПА/НОВОМУ</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#C9BBA8", textTransform: "uppercase", letterSpacing: 3 }}>{eyebrow}</div>
          <div style={{ fontSize: 112, color: "#FF8B24", marginTop: 8, lineHeight: 1.05 }}>{big}</div>
          <div style={{ fontSize: 36, marginTop: 16, color: "#F9EFE1", maxWidth: 1000 }}>{line}</div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#C9BBA8" }}>Проверьте свой бизнес за 3 минуты →</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Cormorant", data: serif, weight: 700, style: "normal" },
        { name: "Inter", data: sans, weight: 500, style: "normal" },
      ],
    },
  );
}
