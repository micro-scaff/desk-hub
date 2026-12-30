import {
  CalendarDays,
  Circle,
  CircleCheck,
  StickyNote
} from "lucide-react";

/**
 * 示意日历、便签和待办在同一工作空间中的用途。
 * @returns 使用当前主题绘制的组件缩影。
 */
export default function WorkspacePreview(): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 620 224"
      fill="var(--surface)"
      stroke="var(--border)">
      <g transform="rotate(-7 218 108)">
        <rect
          x="126"
          y="42"
          width="192"
          height="132"
          rx="14" />

        <CalendarDays
          x={146}
          y={57}
          size={22} />

        <path
          d="M180 69H231"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round" />

        <path
          d="M150 99H290M150 122H290M150 145H290"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray="1 22" />

        <circle
          cx="219"
          cy="122"
          r="8"
          fill="currentColor"
          stroke="none" />
      </g>

      <g transform="rotate(8 430 94)">
        <rect
          x="350"
          y="32"
          width="138"
          height="118"
          rx="12"
          fill="var(--accent-soft)" />

        <StickyNote
          x={449}
          y={45}
          size={22} />

        <path
          d="M371 78H457M371 95H433"
          stroke="currentColor"
          strokeWidth="6"
          opacity=".5"
          strokeLinecap="round" />
      </g>

      <rect
        x="256"
        y="85"
        width="170"
        height="108"
        rx="12" />

      <CircleCheck
        x={272}
        y={99}
        size={19} />

      <CircleCheck
        x={272}
        y={129}
        size={19} />

      <Circle
        x={272}
        y={159}
        size={19} />

      <path
        d="M305 109H396M305 139H368M305 169H389"
        stroke="currentColor"
        strokeWidth="7"
        opacity=".65"
        strokeLinecap="round" />
    </svg>
  );
}
