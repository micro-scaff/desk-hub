import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 依据动作重建腕、膝关节和掌心。接地时脚掌压扁，不改变足底的路线坐标。
 * @param pet 造型及动作模板。
 * @param id 左右前后足编号。
 * @param out 关节表。
 * @param p 动作参数。
 * @param root 运动原点。
 * @param muzzle 进食时前爪跟随的吻部坐标。
 * @param hold 玩具上的握点。
 * @returns {void} 无返回值。
 */
export default function limb(pet: TPetDefinition<"forest">, id: string, out: Record<string, IPart>, p: Record<string, number>, root: IPart["point"], muzzle: IPart["point"], hold: (sign: number) => [number, number]): void {
  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamJump: jump
  } = p;

  const active = run + stretch;

  const sit = 1 - active - rest;

  const near = id.endsWith("L");

  const s = near ? -1 : 1;

  const fore = id.startsWith("F");

  const ferret = pet.anatomy === "ferret";

  const panda = pet.anatomy === "red-panda";

  const reach = fore && (!near || pet.motion.play !== "fox") ? p.ParamReach : 0;

  const beg = fore ? p.ParamRaise ?? 0 : 0;

  const feed = fore && pet.motion.feed !== "fox" ? p.ParamFeed : 0;

  const fruit = fore && pet.motion.feed === "fox" ? p.ParamFeed : 0;

  const lift = p[`ParamLift${id}`] ?? 0;

  const tilt = p[`ParamTilt${id}`] ?? 0;

  const stride = p[`ParamStep${id}`] ?? 0;

  const pressure = p[`ParamPressure${id}`] ?? 0;

  const [
    gripX,
    gripY
  ] = muzzle(s * 19 - .35 * (p.ParamTwist ?? 0), (pet.motion.feed === "ferret" ? 49 : 52 + s * 6) + (p.ParamLower ?? 0));

  const spread = (pet.motion.feed === "red-panda" ? 0 : 13 * p.ParamFeed) + (pet.motion.play === "red-panda" ? 12 : 6) * p.ParamPlay;

  const seated = (ferret ? 135 : 139) + s * (fore ? 19 : (ferret ? 53 : 64 + spread));

  const standing = (fore ? 167 : 68) + s * 7;

  const curled = (fore ? 150 : 100) + s * (fore ? 37 : 43);

  const sleeping = fore && panda ? 205 : 224;

  const stretchX = fore ? 176 + s * 16 : 65 + s * 10;

  const ground = near ? 228 : 218;

  // 从坐姿转向侧面，远侧后肢先收在腹下，穿过前腿后再落地。
  const fold = id === "HR" ? Math.sin(Math.PI * active) : 0;

  const padY = ferret ? 230 : 227;

  const [
    handX,
    handY
  ] = hold(s);

  // 脚先收，再加快横移，末段先减速再落地。
  const retreat = id === "HR" ? (active * (3 - 2 * active) - 1) * active * (standing - seated) : 0;

  const x = retreat + seated * (sit - feed - reach - beg) + gripX * feed + handX * reach + s * 19 * fruit + (136 + s * 61) * beg + standing * run + stretchX * stretch + curled * rest + stride;

  const y = padY * (sit - feed - reach - beg) + (gripY - jump) * feed + (handY - jump) * reach + (143 + 6 * s * p.ParamBreath) * beg + ground * active + sleeping * rest - lift - 35 * fold;

  // 肩、髋与躯干共用投影，弓背、换重心和伸展时从相应部位带动上肢。
  const shoulder = (fore ? 30 : -37) + s * 4;

  const socket = s * (fore ? 27 + 14 * feed : 48);

  const u0 = socket * sit + shoulder * active + .16 * stride + (fore ? 26 : -16) * rest;

  const v0 = (fore ? -3 : 14) * sit + (fore ? 8 : 11) * run + 8 * stretch + 10 * rest + 10 * feed - 11 * reach;

  const [
    hipX,
    projected
  ] = out.Base_Body.point(u0, v0);

  const hipY = projected - jump - 18 * fold;

  const held = feed + reach + beg;

  // 小腿迎着足部旋转，保留脚踝截面；收腕时前臂随握点转过水平线。
  const angle = Math.atan2(hipX - x, y - hipY) * (.55 + .45 * held);

  const cos = Math.cos(angle);

  const sin = Math.sin(angle);

  const leg: IPart = {
    columns: 4,
    rows: 9,
    point(u, v) {
      const t = Math.max(0, Math.min(1, v / 44));

      const bow = Math.sin(Math.PI * t);

      const bend = active * (fore ? -7 : 10) * (1 + .025 * lift) * (1 - t) + (fore ? -2 : 4) * s * (1 - active);

      const width = pet.shape.legWidth * (1 - .21 * active * t + .05 * p.ParamGrow + .1 * sit * t);

      const cap = (v - 44 * t) * (.76 + .14 * held);

      const normal = bow * bend + u * width;

      return root(hipX + (x - hipX) * t + normal * cos - cap * sin, hipY + (y - hipY) * t + normal * sin + cap * cos);
    }
  };

  const turn = tilt + (fore ? 0 : s * 11) * (1 - active) + (pet.motion.play === "fox" ? 36 : s * 17) * reach + s * 157 * beg + s * 23 * feed;

  const scale = ferret ? .72 : (fore ? .89 : .96);

  const foot = joint(root, x, y, turn, scale);

  const paw: IPart = {
    point: (u, v) => {
      return foot(u, v + (13 - v) * (.08 * pressure + .09 * active));
    }
  };

  if (!near) {
    const depth = fore ? active : Math.min(1, active * 7);

    const back = {
      ...leg,
      alpha: depth
    };

    out[`Base_LegFar${id}`] = back;
    out[`Paws_SockFar${id}`] = back;
    out[`LegShineFar${id}`] = back;
    const front = {
      ...paw,
      alpha: 1 - depth
    };

    out[`Paws_FootFront${id}`] = front;
    out[`FootLightFront${id}`] = front;
    leg.alpha = 1 - depth;
    paw.alpha = depth;
  }

  out[`Base_Leg${id}`] = leg;
  out[`Paws_Sock${id}`] = leg;
  out[`LegShine${id}`] = leg;
  out[`Paws_Foot${id}`] = paw;
  out[`FootLight${id}`] = paw;
  out[`Pads${id}`] = {
    ...paw,
    alpha: (leg.alpha ?? 1) * Math.max(pet.motion.play === "fox" ? reach : 0, beg, rest * (panda && fore ? .12 : .98), fore ? 0 : sit)
  };
}
