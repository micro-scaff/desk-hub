/**
 * 随帧更新的叠加内容，指针坐标归一化，点击发生后短暂提供按钮编号。
 */
interface IFrame {
  pointer?: {x: number;
y: number;
button?: "left" | "right";};
  shortcut?: string;
  subtitle?: string;
  overlay?: HTMLCanvasElement;
  draft?: HTMLCanvasElement;
}

export default IFrame;
