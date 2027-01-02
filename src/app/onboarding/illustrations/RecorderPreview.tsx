/**
 * 首次引导中的录屏示意图，仅使用主题色和静态矢量图形。
 */
import {
  Captions,
  Mic,
  MousePointer2,
  Pause,
  Square
} from "lucide-react";

/**
 * 用演示文稿的局部录制画面展示选区、字幕和悬浮控制条。
 * @returns 与截图步骤尺寸一致的装饰性插图。
 */
export default function RecorderPreview(): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 620 224"
      fill="var(--surface)"
      strokeLinecap="round"
      strokeLinejoin="round">
      <rect
        x="132"
        y="23"
        width="356"
        height="156"
        rx="13"
        stroke="var(--border)" />

      <path
        d="M149 36h.1M161 36h.1M173 36h.1"
        stroke="currentColor"
        strokeWidth="6"
        opacity=".45" />

      <rect
        x="166"
        y="50"
        width="288"
        height="102"
        rx="6"
        fill="var(--accent-faint)"
        stroke="var(--selection)" />

      <g stroke="currentColor">
        <path
          d="M182 50H172Q166 50 166 56V66M438 50H448Q454 50 454 56V66
             M166 136V146Q166 152 172 152H182M454 136V146Q454 152 448 152H438"
          fill="none"
          strokeWidth="3" />

        <path
          d="M196 74H258"
          strokeWidth="8" />

        <path
          d="M195 90H287M195 102H268"
          opacity=".35"
          strokeWidth="5" />

        <path
          d="M319 101 348 79 372 89 410 65 427 72V108H319Z"
          fill="currentColor"
          stroke="none"
          opacity=".15" />

        <path
          d="M319 101 348 79 372 89 410 65 427 72"
          fill="none"
          strokeWidth="3" />
      </g>

      <MousePointer2
        x={390}
        y={74}
        size={28}
        fill="var(--text)"
        stroke="var(--surface)"
        strokeWidth={1.5} />

      <rect
        x="229"
        y="117"
        width="162"
        height="24"
        rx="6"
        fill="currentColor" />

      <Captions
        x={238}
        y={120}
        size={18}
        stroke="var(--surface)" />

      <path
        d="M266 129H302M312 129H327M337 129H378"
        stroke="var(--surface)"
        strokeWidth="4" />

      <rect
        x="171"
        y="164"
        width="278"
        height="40"
        rx="10"
        stroke="var(--border)" />

      <circle
        cx="193"
        cy="184"
        r="5"
        fill="var(--danger)"
        stroke="var(--danger)"
        strokeOpacity=".15"
        strokeWidth="6" />

      <text
        x="208"
        y="189"
        fill="var(--text)"
        fontSize="15"
        fontWeight="600">
        00:00:42
      </text>

      <path
        d="M282 174V194M357 174V194"
        stroke="var(--border)" />

      <Pause
        x={294}
        y={175}
        size={18}
        fill="currentColor" />

      <Square
        x={327}
        y={175}
        size={18}
        stroke="var(--danger)"
        fill="var(--danger)" />

      <Mic
        x={368}
        y={175}
        size={18} />

      <path
        d="M394 182v4M400 179v10M406 175v18M412 181v6M418 178v12M424 180v8M430 183v2"
        stroke="currentColor"
        strokeWidth="3" />
    </svg>
  );
}
