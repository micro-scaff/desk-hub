/**
 * 首次引导中的截图选区与操作示意图。
 */
import {
  Check,
  Download,
  MousePointer2,
  Pencil,
  Pin,
  ScanText,
  Square
} from "lucide-react";

const tools = [
  Square,
  Pencil,
  ScanText,
  Pin,
  Download,
  Check
];

/**
 * 示意普通截图的框选范围、标注和选区工具栏。
 * @returns 使用主题色绘制的静态预览。
 */
export default function CapturePreview(): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 620 224"
      fill="currentColor">
      <rect
        x="132"
        y="23"
        width="356"
        height="156"
        rx="13"
        fill="var(--surface)" />

      <rect
        x="132"
        y="23"
        width="356"
        height="156"
        rx="13"
        opacity=".08" />

      <circle
        cx="363"
        cy="69"
        r="20"
        opacity=".45" />

      <path
        d="M132 122 217 70 298 122 346 97 416 141 488 100V166Q488 179 475 179H145Q132 179 132 166Z"
        opacity=".22" />

      <path
        d="M132 146Q210 92 304 133T488 136V166Q488 179 475 179H145Q132 179 132 166Z"
        opacity=".34" />

      <g
        stroke="currentColor"
        strokeWidth="2"
        fill="var(--surface)">
        <path
          d="M184 43H436V150H184Z"
          fill="none" />

        <circle
          cx="184"
          cy="43"
          r="4" />

        <circle
          cx="184"
          cy="150"
          r="4" />

        <circle
          cx="436"
          cy="43"
          r="4" />

        <circle
          cx="436"
          cy="150"
          r="4" />
      </g>

      <path
        d="M273 110Q291 64 326 69M313 59 327 69 315 82"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round" />

      <rect
        x="216"
        y="164"
        width="220"
        height="40"
        rx="10"
        fill="var(--surface)"
        stroke="var(--border)" />

      <rect
        x="260"
        y="170"
        width="28"
        height="28"
        rx="6"
        fill="var(--accent-soft)" />

      {tools.map((icon, index) => {
        const Icon = icon;

        return (
          <Icon
            key={Icon.displayName}
            size={18}
            x={231 + index * 34}
            y={175} />
        );
      })}

      <MousePointer2
        x={428}
        y={142}
        size={30}
        fill="var(--text)"
        stroke="var(--surface)"
        strokeWidth={1.5} />
    </svg>
  );
}
