import type IPart from "../../pixi/rig/IPart";
import joint from "../../pixi/rig/joint";
import type TKind from "./TKind";
import anatomy from "./anatomy";

/**
 * 拟合前臂与后膝，落地时以脚底为支点；进食时前爪跟随口鼻捧住食物。
 * @param kind 小宠物种。
 * @param id 当前脚的前后、左右代号。
 * @param result 本帧图层表。
 * @param p 姿态及步相。
 * @param root 根关节。
 * @param mouth 口鼻关节。
 * @returns {void} 无返回值。
 */
export default function leg(kind: TKind, id: string, result: Record<string, IPart>, p: Record<string, number>, root: IPart["point"], mouth: IPart["point"]): void {
  const fore = id.startsWith("F");

  const near = id.endsWith("L");

  const side = near ? -1 : 1;

  const bunny = kind === "rabbit";

  const chin = kind === "chinchilla";

  const hamster = kind === "hamster";

  const pig = kind === "guinea-pig";

  const tiny = hamster || chin;

  const compact = hamster || pig;

  const {
    ParamRun: run, ParamRest: rest, ParamFeed: feed, ParamStretch: stretch
  } = p;

  const active = run + stretch;

  const center = anatomy[kind].x;

  const lift = p[`ParamLift${id}`] ?? 0;

  const travel = p[`ParamStep${id}`] ?? 0;

  const tilt = p[`ParamTilt${id}`] ?? 0;

  const pressure = p[`ParamPressure${id}`] ?? 0;

  const sit = 1 - active - rest;

  const bat = fore && !near ? p.ParamReach : 0;

  const hold = fore ? feed : 0;

  const groom = fore ? p.ParamGroom ?? 0 : 0;

  const seated = fore ? (tiny ? 19 : 22) : (tiny ? 43 : 56);

  const pos = center + side * seated;

  const ground = near ? 228 : (compact ? 223 : 220);

  const hands = chin ? 192 : 202;

  const sitY = fore ? (tiny ? hands : 228) : 226;

  const planted = (fore ? 164 : 68) + side * (compact ? 9 : 6) + (compact && !fore ? 7 : 0);

  const reach = (fore ? 172 : 56) + side * 15 + (compact && !fore ? 13 : 0);

  const curled = fore ? 145 + side * 38 + 8 * p.ParamRoll : 114 + side * 45 - 5 * p.ParamRoll;

  const [
    handX,
    handY
  ] = mouth(side * (pig ? 19 : 16), 44 + (p.ParamLowerFood ?? 0));

  // 触球时把落点换回小宠的局部坐标，抵消起跳高度。
  const tapY = 229 - anatomy[kind].ball * p.ParamBallY - p.ParamJump;

  const targetX = pos * (sit - hold - bat) + planted * run + reach * stretch + curled * rest + travel + handX * hold + 183 * bat;

  const targetY = sitY * (sit - hold - bat) + ground * active + 227 * rest - lift + (handY - p.ParamJump) * hold + tapY * bat;

  const rub = p.ParamRub ?? 0;

  const footX = targetX + (handX - targetX + side * (4 + 6 * rub)) * groom;

  const footY = targetY + (handY - p.ParamJump - targetY - 14 - 13 * rub) * groom;

  const socket = center + side * (fore ? (tiny ? 31 : 25) : (tiny ? 39 : 47));

  const shoulder = (fore ? 150 + 11 * stretch : 71) + side * 6 + (compact ? .33 : .12) * travel;

  const hipX = socket * sit + shoulder * active + (fore ? 131 : 109) * rest;

  const high = (fore ? 165 : 172) * run + (fore ? 186 : 161) * stretch;

  // 短足的后膝收在腹下，抬脚时髋骨也稍微上提。
  const low = (fore ? 190 : 193) * run + (fore ? 191 : 185) * stretch - .23 * lift * active;

  const hipY = (fore ? 177 : 189) * sit + p.ParamBob + (compact ? low : high) + (fore ? 199 : 200) * rest;

  const limb: IPart = {
    columns: 4,
    rows: 10,
    point(x, y) {
      const t = Math.max(0, Math.min(1, y / 44));

      const bow = Math.sin(Math.PI * t);

      const step = fore ? -(8 + .45 * lift) * bow * (1 - t) : (9 + lift * .3) * bow * (1 - t) + 3 * Math.sin(2 * Math.PI * t);

      const curve = active * step * (compact ? .44 : 1) + side * bow * (fore ? 4 : 3) * (1 - active);

      const taper = compact && !fore ? .22 : 0;

      const width = (fore ? (tiny ? .8 : .96) : 1.02) * (1 + .06 * p.ParamGrow - active * (taper + .21 * t));

      const anchor = fore ? -2 * active : 0;

      return root(hipX + (footX + anchor - hipX) * t + x * width + curve, hipY + (footY - hipY) * y / 44);
    }
  };

  if (!near) {
    result[`Base_LegFar${id}`] = {
      ...limb,
      alpha: active
    };
    result[`ShinFar${id}`] = result[`Base_LegFar${id}`];
    limb.alpha = 1 - active;
  }

  result[`Base_Leg${id}`] = limb;
  result[`Shin${id}`] = limb;

  const rear = bunny ? 1.04 : .83;

  const size = fore ? (tiny ? .69 : .85) : rear;

  const turn = tilt + (fore ? (tiny ? side * 22 : -side * 4) : side * 12) * (1 - active) + bat * 39 + side * groom * 20;

  const foot = joint(root, footX, footY, turn, size);

  const paw: IPart = {
    point(x, y) {
      return foot(x * (1 + (bunny && !fore ? .15 : 0) * active), y + (13 - y) * (.09 * pressure + .12 * active));
    }
  };

  // 远侧脚在回摆时藏到腹部后面，支撑时仍保持足底位置。
  if (!near) {
    result[`Paws_FootFront${id}`] = {
      ...paw,
      alpha: 1 - active
    };
    result[`PawLightFront${id}`] = result[`Paws_FootFront${id}`];
    paw.alpha = active;
  }

  result[`Paws_Foot${id}`] = paw;
  result[`PawLight${id}`] = paw;

  if (!bunny) {
    result[`Pads${id}`] = {
      ...paw,
      alpha: fore ? Math.max(bat, rest) : rest
    };
  }
}
