import type {
  JSX
} from "react";

/**
 * 绘制文件导入区的图标。
 * @param props 图标参数。
 * @param props.kind 图片、文档或滚动截图。
 * @returns 导入类型对应的插图。
 */
export default function FileArtwork({
  kind
}: { kind: "image" | "document" | "scroll" }): JSX.Element {
  const image = kind === "image";

  return (
    <svg
      width="192"
      height="144"
      viewBox="0 0 192 144"
      fill="none"
      aria-hidden>
      <ellipse
        cx="96"
        cy="128"
        rx="60"
        ry="5"
        fill="currentColor"
        opacity=".09" />

      <g
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".46">
        <path d="M22 40v10m-5-5h10m135-25v8m-4-4h8M21 102h6m-3-3v6" />

        <circle
          cx="174"
          cy="66"
          r="3" />
      </g>

      <rect
        x={image ? 36 : 52}
        y={image ? 25 : 19}
        width={image ? 104 : 76}
        height={image ? 80 : 94}
        rx="11"
        transform="rotate(-12 94 70)"
        fill="var(--accent-soft)"
        stroke="currentColor"
        strokeOpacity=".2" />

      <g transform="rotate(6 96 72)">
        {image ? (
          <>
            <rect
              x="44"
              y="31"
              width="108"
              height="86"
              rx="11"
              fill="var(--surface)"
              stroke="currentColor"
              strokeOpacity=".42"
              strokeWidth="1.5" />

            <rect
              x="52"
              y="39"
              width="92"
              height="63"
              rx="6"
              fill="var(--accent-soft)" />

            <circle
              cx="76"
              cy="58"
              r="10"
              fill="var(--accent)" />

            <path
              d="M64 102 110 54q4-4 8 0l26 25v17q0 6-6 6Z"
              fill="currentColor"
              opacity=".4" />

            <path
              d="m52 87 14-14q4-4 8 0l29 29H58q-6 0-6-6Z"
              fill="currentColor"
              opacity=".78" />
          </>
        ) : (
          <g
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round">
            <path
              d="M69 21h47l21 21v68a9 9 0 0 1-9 9H69a9 9 0 0 1-9-9V30a9 9 0 0 1 9-9Z"
              fill="var(--surface)"
              strokeOpacity=".42" />

            <path
              d="M116 21v14q0 7 7 7h14Z"
              fill="var(--accent-soft)"
              strokeOpacity=".42" />

            <path
              d="M75 42h20"
              strokeWidth="7"
              strokeLinecap="round"
              opacity=".8" />

            <path
              d="M75 62h46M75 75h46M75 88h26"
              strokeWidth="5"
              strokeLinecap="round"
              opacity=".38" />
          </g>
        )}
      </g>

      <g transform={image ? "translate(140 106)" : "translate(130 105)"}>
        <circle
          r="21"
          fill="var(--accent)"
          stroke="var(--surface)"
          strokeWidth="3" />

        <path
          d={kind === "scroll" ? "M0-9V9m-8-8 8 8 8-8" : "M0 9V-9m-8 8 8-8 8 8"}
          stroke="var(--on-accent)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round" />
      </g>
    </svg>
  );
}
