/** 将奶糖当前已求解的骨架、眼睑和嘴部边界转换为调试路径。 */
import type IPart from "../../rig/types/IPart";
import type ILegPart from "../rig/ILegPart";

type TPoint = ReturnType<IPart["point"]>;

type TPaths = Record<"lines" | "dots" | "grid" | "features", string>;

const legs = [
  "HL",
  "FL",
  "HR",
  "FR"
];

/**
 * 只保留画幅内一位小数，避免逐帧更新大量不可见的亚像素数字。
 * @param point 投影后的二维坐标。
 * @returns 可直接拼入路径的点。
 */
function xy(point: TPoint): string {
  return `${point[0].toFixed(1)} ${point[1].toFixed(1)}`;
}

/**
 * 沿两个单独控制的边缘采样，闭合和半闭合时仍能检查交叠量。
 * @param parts 本帧经过头部变换的图层。
 * @returns 双眼开合边界和上下唇轮廓。
 */
function contours(parts: Record<string, IPart>): string {
  let result = "";

  for (const side of [
    0,
    1
  ]) {
    const top = parts[`upperLid${side}`].point;

    const bottom = parts[`lowerLid${side}`].point;

    // 有效眼角位于眼皮贴图内部，两侧保留了覆盖眼白的绒毛。
    for (let i = 0; i <= 12; i++) {
      result += (i ? "L" : "M") + xy(top(.1 + .8 * i / 12, 1));
    }

    for (let i = 12; i >= 0; i--) {
      result += `L${ xy(bottom(.1 + .8 * i / 12, 0))}`;
    }

    result += "Z";
  }

  for (const edge of [
    0,
    1
  ]) {
    for (let i = 0; i <= 8; i++) {
      result += (i ? "L" : "M") + xy(parts.mouth.point(i / 8, edge));
    }
  }

  return result;
}

/**
 * 复用分段肢体的实际关节锚点，不占用额外的骨架解算或动画时钟。
 * @param parts 当前绘制帧中的图层。
 * @returns 骨架线、关节圆点、头部网格和五官开合范围。
 */
export default function bonePaths(parts: Record<string, IPart>): TPaths {
  let lines = "";

  let dots = "";

  let grid = "";

  /**
   * 在调试层用圆点标记骨骼端点，圆的半径为两个画幅单位。
   * @param point 当前关节中心。
   * @returns {void} 无返回值。
   */
  function mark(point: TPoint): void {
    dots += `M${xy(point)}m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z`;
  }

  for (const id of legs) {
    const arm = parts[`${id}Upper`] as ILegPart;

    const chain = arm.joints();

    for (const [
      index,
      point
    ] of chain.entries()) {
      lines += (index ? "L" : "M") + xy(point);
      mark(point);
    }
  }

  for (const part of [
    parts.body,
    parts.rearTail
  ]) {
    for (let i = 0; i <= 12; i++) {
      const point = part.point(i / 12, .5);

      lines += (i ? "L" : "M") + xy(point);

      if (i % 6 === 0) {
        mark(point);
      }
    }
  }

  // 脸部底图保留原画的局部坐标，眼睑与嘴部采用各自的归一化贴图坐标。
  for (let i = -20; i <= 20; i += 5) {
    let row = "";

    let column = "";

    for (let j = -20; j <= 20; j += 5) {
      const command = j === -20 ? "M" : "L";

      row += command + xy(parts.face.point(j, i));
      column += command + xy(parts.face.point(i, j));
    }

    grid += row + column;
  }

  return {
    lines,
    dots,
    grid,
    features: contours(parts)
  };
}
