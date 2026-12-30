/**
 * 展示使用当前文字颜色的 DeskHub 品牌图形。
 * @param props 图形配置。
 * @param props.size 图形宽度，默认使用侧栏的原始尺寸。
 * @returns 等比例缩放的装饰性图形。
 */
export default function BrandMark({
  size = 36
}: { size?: number }): React.JSX.Element {
  return (
    <svg
      width={size}
      height={Math.round(size * 42 / 40)}
      viewBox="0 0 40 42"
      fill="none"
      aria-hidden="true">
      <path
        fill="currentColor"
        d="M9 4Q9 0 13 2L31 10Q38 13 38 22V28L9 15Z" />

      <path
        fill="currentColor"
        d="M9 14L21 18Q27 20 27 24T21 30L5 39H21Q38 39 38 23Q38 17 34 13L9 4Z" />

      <path
        fill="white"
        opacity=".25"
        d="M9 3Q9 0 13 2L31 10Q34 11 35 13L20 19L9 15Z" />

      <path
        fill="black"
        opacity=".25"
        d="M5 39L21 30Q29 30 32 36Q28 39 21 39Z" />

      <rect
        x="2"
        y="15"
        width="14"
        height="24"
        rx="3"
        fill="currentColor" />

      <path
        fill="white"
        opacity=".16"
        d="M2 36V18Q2 15 5 15H13Q16 15 16 18V28Z" />
    </svg>
  );
}
