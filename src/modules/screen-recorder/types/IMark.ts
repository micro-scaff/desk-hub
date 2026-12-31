/**
 * 归一化后的笔迹、箭头、矩形或文字。
 */
interface IMark {
  tool: "pen" | "arrow" | "box" | "text";
  color: string;
  points: {x: number;
y: number;}[];
  text: string;
}

export default IMark;
