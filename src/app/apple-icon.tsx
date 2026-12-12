import { ImageResponse } from "next/og";

// Home-screen icon (iOS): the same three rising bars as icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const bar = (height: number, opacity: number) => (
  <div style={{ width: 28, height, borderRadius: 7, background: "#ff8b24", opacity }} />
);

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "center",
          gap: 14,
          paddingBottom: 34,
          background: "#1a140f",
        }}
      >
        {bar(45, 0.45)}
        {bar(73, 0.7)}
        {bar(107, 1)}
      </div>
    ),
    size,
  );
}
