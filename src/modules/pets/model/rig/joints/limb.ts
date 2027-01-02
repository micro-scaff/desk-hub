/** 沿关节连线投影前后肢及对应纹理。 */
import type IPart from "../types/IPart";
import ease from "../../../utils/math/ease";

type TPoint = [number, number];

interface ILeg {
  root: IPart["point"];
  shoulder: TPoint;
  ankle: TPoint;
  paw: IPart;
  section: (x: number, t: number) => number;
}

/**
 * 沿肩腕或髋踝连线投影四肢，保留垂直于骨轴的厚度。收爪时把短臂藏到掌下。
 * @param root 躯干所在坐标系。
 * @param shoulder 肩或髋部。
 * @param ankle 腕或踝部。
 * @param section 局部截面的宽度、弯曲偏移。
 * @returns 含有肩帽及腕端余量的四肢网格。
 */
function limb(root: IPart["point"], shoulder: TPoint, ankle: TPoint, section: (x: number, t: number) => number): IPart {
  const xAxis = ankle[0] - shoulder[0];

  const yAxis = ankle[1] - shoulder[1];

  const distance = Math.hypot(xAxis, yAxis);

  const dx = distance > .001 ? xAxis / distance : 0;

  const dy = distance > .001 ? yAxis / distance : 1;

  const span = Math.max(14, distance);

  const extension = Math.min(1, distance / 23);

  return {
    rows: 12,
    columns: 4,
    point(x, y) {
      const t = Math.min(1, Math.max(0, y / 44));

      const across = section(x, t) * (.76 + .24 * extension);

      // 折臂时让余量对称地收进掌心，手掌越过肩线时避免肩帽绕掌心翻转。
      const along = (t - .5) * span - .5 * distance + (y - 44 * t) * .72 * extension;

      return root(ankle[0] + along * dx + across * dy, ankle[1] + along * dy - across * dx);
    }
  };
}

/**
 * 转身时先画出完整的后层，再随腹部遮挡淡出前层，避免足尖和脚踝同时半透明。
 * @param parts 已装配的图层。
 * @param id 足部编号。
 * @param active 侧身程度。
 * @param leg 肩髋、腕踝、脚掌及局部形变。
 * @returns {void} 无返回值。
 */
export default function placeLeg(parts: Record<string, IPart>, id: string, active: number, leg: ILeg): void {
  const arm = limb(leg.root, leg.shoulder, leg.ankle, leg.section);

  const {
    paw
  } = leg;

  if (id.endsWith("R")) {
    const far = Math.min(1, active * 5);

    const front = 1 - ease((active - .18) / .28);

    parts[`Base_LegFar${id}`] = {
      ...arm,
      alpha: far
    };
    parts[`ShinFar${id}`] = parts[`Base_LegFar${id}`];
    arm.alpha = front;
    parts[`Paws_FootFront${id}`] = {
      ...paw,
      alpha: front
    };
    parts[`PawLightFront${id}`] = parts[`Paws_FootFront${id}`];
    paw.alpha = far;
  }

  parts[`Base_Leg${id}`] = arm;
  parts[`Shin${id}`] = arm;
  parts[`Paws_Foot${id}`] = paw;
  parts[`PawLight${id}`] = paw;
}
