/**
 * 字幕外观，字号与描边按照 1080 高度缩放，中心位置归一化。
 */
interface ISubtitleStyle {
  font: string;
  size: number;
  color: string;
  outline: string;
  stroke: number;
  background: string;
  opacity: number;
  x: number;
  y: number;
}

export default ISubtitleStyle;
