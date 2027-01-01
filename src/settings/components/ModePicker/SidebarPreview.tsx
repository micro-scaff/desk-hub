/**
 * 在外观设置中预览收藏工具和底部搜索入口的布局。
 */
import {
  Image,
  ScanLine,
  Search
} from "lucide-react";

/**
 * 预览侧栏只显示图标或同时显示文字的布局。
 * @param props 侧栏预览设置。
 * @param props.labels 是否在图标旁显示工具名称。
 * @returns 对应侧栏模式的示意图。
 */
export default function SidebarPreview({
  labels
}: { labels: boolean }): React.JSX.Element {
  const width = labels ? 54 : 24;

  return (
    <svg
      viewBox="0 0 134 56"
      preserveAspectRatio="none">
      <rect
        width={width}
        height={56}
        fill="currentColor"
        opacity=".08" />

      <rect
        x={4}
        y={21}
        width={width - 8}
        height={14}
        rx={3}
        fill="var(--accent)" />

      <Image
        x={7}
        y={7}
        size={10} />

      <ScanLine
        x={7}
        y={23}
        size={10}
        color="var(--on-accent)" />

      <Search
        x={7}
        y={39}
        size={10} />

      {labels && (
        <g
          strokeWidth={3}
          strokeLinecap="round">
          <path
            stroke="currentColor"
            opacity=".6"
            d="M22 12h20M22 44h24" />

          <path
            stroke="var(--on-accent)"
            d="M22 28h20" />
        </g>
      )}

      <g
        transform={`translate(${width} 0)`}
        stroke="currentColor"
        strokeLinecap="round">
        <path
          strokeWidth={4}
          opacity=".66"
          d="M11 14h27" />

        <path
          strokeWidth={3}
          opacity=".25"
          d={`M11 27H${121 - width}M11 35H${105 - width}`} />
      </g>
    </svg>
  );
}
