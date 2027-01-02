/** 奶糖的胸腰、骨盆、肩胛、颈椎和头骨坐标，单位为 256 画幅内的逻辑点。 */
import profiles from "../stages/profiles";

type TPoint = [number, number];

interface ISkeleton {
  p: Record<string, number>;
  stage: 0 | 1 | 2;
  spec: typeof profiles[number];
  hip: TPoint;
  shoulder: TPoint;
  head: TPoint;
  neck: TPoint;
  world: (x: number, y: number) => TPoint;
  face: (x: number, y: number) => TPoint;
  skull: (x: number, y: number) => TPoint;
  socket: (leg: string) => TPoint;
  flip: number;
  bank: number;
  frontView: number;
}

/**
 * 以骨盆、胸腔和足底支撑确定身体的位置，颈椎反向补偿步行颠簸。
 * @param p 已采样的动作参数。
 * @param stage 年龄。
 * @returns 重心、独立的四肢根节点、头部和全局坐标变换。
 */
export default function skeleton(p: Record<string, number>, stage: 0 | 1 | 2): ISkeleton {
  const spec = profiles[stage];

  const {
    sit, lie, stretch, breath, feed, drag, walk, spine, low, shift
  } = p;

  const bob = p.bob - breath * (1.6 - walk);

  const frontView = Math.sin(Math.PI * p.turn) ** 2;

  const span = 1 - frontView;

  const arc = Math.sin(p.roll * Math.PI);

  const flip = arc ** 2;

  const bank = Math.sin(p.roll * Math.PI * 2);

  const hip: TPoint = [
    (spec.hip + 10 * sit - stretch * 5 + 8 * drag + spine * 6 + shift) * span + 120 * frontView,
    spec.belly + bob * .65 + (181 - spec.belly) * sit + (187 - spec.belly) * lie - stretch * 11 + p.rear + low * 18
  ];

  const shoulder: TPoint = [
    (spec.shoulder + 4 * lie - 5 * sit - 7 * drag - spine * 5 + shift) * span + 136 * frontView,
    spec.chest + bob - 13 * sit + (185 - spec.chest) * lie + 39 * stretch + feed * 21 + p.front + low * 24
  ];

  const head: TPoint = [
    (spec.face + p.headX + p.yaw * 3 - (stage === 0 ? 2 : 17) * sit + lie * 4 + stretch * 3 - 9 * drag + shift) * span + 128 * frontView,
    spec.eyes + p.headY + p.pitch * 3 + bob - (stage === 2 ? 13 : 17) * sit + spec.restHeight * lie + 52 * stretch + feed * (172 - spec.eyes)
      + (stage === 0 ? 10 : 14) * walk + low * 30 + p.front * .36 + frontView * 5
  ];

  // 舌头伸到碗口时，抵消呼吸和身体起伏。幼猫鼻唇距离更长，头部停得更高。
  const contact = feed * p.tongue;

  const dining = stage === 0 ? 173 : 179;

  head[1] += (dining - head[1]) * contact;

  // 下巴贴住固定的手腕时只留轻微起伏，不再随整段脊柱上下漂动。
  const pillow = (stage === 0 ? 168 : 178) + .48 * breath;

  head[1] += (pillow - head[1]) * (p.resting ?? 0);
  const height = p.jump + drag * 14;

  head[0] = Math.max(114, Math.min(spec.muzzleLimit, head[0]));
  head[1] = Math.max(spec.top + height, Math.min(181, head[1]));
  const neck: TPoint = [
    head[0] * .41 + shoulder[0] * .59,
    head[1] * .37 + shoulder[1] * .63
  ];

  const horizontal = stage === 2 ? 14 : 24;

  const level = Math.max(walk, frontView);

  const angle = (bank * 15 + flip * 24 + p.tilt + spec.angle + (horizontal - spec.angle) * level + feed * 25 + lie * 4) * Math.PI / 180;

  const sn = Math.sin(angle);

  const cs = Math.cos(angle);

  /**
   * 翻身绕脊柱滚动，起跳时全部关节离地，转身经过正面后交换投影方向。
   * @param x 当前横坐标。
   * @param y 当前纵坐标。
   * @returns 画幅内坐标。
   */
  function world(x: number, y: number): TPoint {
    return [
      p.turn > .5 ? 256 - x : x + 5 * bank,
      y - height + flip * 9
    ];
  }

  /**
   * 用头部的局部坐标定位洗脸或抓耳时的目标。
   * @param x 相对眼中心的水平距离。
   * @param y 相对眼中心的垂直距离。
   * @returns 整体位移之前的接触点。
   */
  function skull(x: number, y: number): TPoint {
    return [
      head[0] + x * cs - y * sn - flip * 4,
      head[1] + x * sn + y * cs + flip * 26
    ];
  }

  /**
   * 头颈关节带动五官，翻身时脸朝向腹部。
   * @param x 相对眼中心的水平距离。
   * @param y 相对眼中心的垂直距离。
   * @returns 画布坐标。
   */
  function face(x: number, y: number): TPoint {
    return world(...skull(x, y));
  }

  /**
   * 肩胛在胸廓表面滑动。髋部活动较小，承重阶段受地面反作用上推。
   * @param leg 四肢代号。
   * @returns 独立的肩或髋关节轴心。
   */
  function socket(leg: string): TPoint {
    const front = leg[0] === "F";

    const near = leg[1] === "R";

    const drive = p[`ParamDrive${leg}`] * span;

    const pressure = p[`ParamPressure${leg}`];

    const [
      x,
      y
    ] = front ? shoulder : hip;

    const glide = front ? 10 * spec.shoulderGlide : 5;

    const side = (near ? -1 : 1) * (front ? 19 : 30);

    const offset = (near ? -6 : 10) * span + frontView * (side - (front ? 8 : -8));

    const pivot = front ? 4 - 12 * lie - 10 * stretch : 2 - 17 * lie - 10 * sit;

    const fold = near && !front ? sit * 7 : 0;

    const reach = p[`ParamLift${leg}`] * .16 * span;

    return [
      x + offset + drive * glide - fold,
      y + pivot - pressure * walk * 3 - reach - 2 * Math.abs(drive) - p.low * 7
    ];
  }

  return {
    p,
    stage,
    spec,
    hip,
    shoulder,
    head,
    neck,
    world,
    face,
    skull,
    socket,
    flip,
    bank,
    frontView
  };
}
