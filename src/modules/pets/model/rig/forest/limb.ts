/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import type TToy from "./TToy";
import legCurve from "../joints/legCurve";

/**
 * 依据动作重建腕、膝关节和掌心。接地时脚掌压扁，不改变足底的路线坐标。
 * @param pet 物种定义。
 * @param id 左右前后足编号。
 * @param out 关节表。
 * @param p 动作参数。
 * @param root 运动原点。
 * @param muzzle 进食时前爪跟随的吻部坐标。
 * @param hold 玩具上的握点。
 * @returns {void} 无返回值。
 */
export default function limb(pet: TPetDefinition<"ferret" | "fox" | "red-panda">, id: string, out: Record<string, IPart>, p: Record<string, number>, root: IPart["point"], muzzle: IPart["point"], hold: ReturnType<TToy>): void {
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

  const reach = fore && (!near || !hold.rightOnly) ? p.ParamReach : 0;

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

  const spread = (pet.motion.feed === "red-panda" ? 0 : 13 * p.ParamFeed) + hold.spread * p.ParamPlay;

  const seated = (ferret ? 135 : 139) + s * (fore ? 19 : (ferret ? 53 : 64 + spread));

  // 雪貂成对蹬地，两掌之间留出宽度。交替步的两侧足迹主要靠远近区分。
  const standing = (fore ? 159 : 65) + s * (ferret ? 17 : 2);

  const curled = (fore ? 150 : 100) + s * (fore ? 37 : 43);

  const sleeping = fore && panda ? 205 : 224;

  const stretchX = fore ? 176 + s * 16 : 65 + s * 10;

  const ground = 228 * active - (near ? 0 : 5 * run + 10 * stretch);

  // 换面时远侧后肢收在腹下，交替步优先收起已经离地的前掌。
  const raised = Math.min(run, Math.max(0, (p.ParamLiftFL ?? 0) / 5 - run));

  const pass = fore && !ferret ? (near ? raised : run - raised) * (1 - active) : 0;

  const fold = id === "HR" ? Math.sin(Math.PI * active) : 2.2 * pass;

  const padY = ferret ? 230 : 227;

  const [
    handX,
    handY
  ] = hold.point(s);

  // 脚先收，再加快横移，末段先减速再落地。
  const retreat = id === "HR" ? (active * (3 - 2 * active) - 1) * ((standing - seated) * run + (stretchX - seated) * stretch) : 0;

  const x = retreat + seated * (sit - feed - reach - beg) + gripX * feed + handX * reach + s * 19 * fruit + (136 + s * 61) * beg + standing * run + stretchX * stretch + curled * rest + stride;

  const y = padY * (sit - feed - reach - beg) + (gripY - jump) * feed + (handY - jump) * reach + (143 + 6 * s * p.ParamBreath) * beg + ground + sleeping * rest - lift - 35 * fold;

  // 肩、髋与躯干共用投影，弓背、换重心和伸展时从相应部位带动上肢。
  const shoulder = (fore ? 34 : -36) + s * (ferret ? 9 : 3);

  const extended = (fore ? 30 : -37) + s * 4;

  const socket = s * (fore ? 27 + 14 * feed : 48);

  const u0 = socket * sit + shoulder * run + extended * stretch + (fore ? 26 : -16) * rest + (.16 + .13 * run) * stride;

  // 雪貂拱起的是脊背，肩髋只跟随部分高度，避免四肢被同步拉长。
  const back = ferret ? 3 + 10 * (p.ParamArch ?? 0) : 0;

  const v0 = (fore ? -3 : 14) * sit + ((fore ? 8 : 11) + back) * run + 8 * stretch + 10 * rest + 10 * feed - 11 * reach;

  const [
    hipX,
    projected
  ] = out.Base_Body.point(u0, v0);

  const span = pet.shape.legLength - (ferret ? 6 : 5) - (near ? 0 : 5);

  const ankle = x - 3 * run;

  const curve = legCurve(fore, span, ankle - hipX, y - projected + jump + 18 * fold + .22 * run * lift, run);

  const hipY = y - curve.height;

  const held = feed + reach + beg;

  // 小腿迎着足部旋转，保留脚踝截面；收腕时前臂随握点转过水平线。
  const angle = Math.atan2(hipX - ankle, y - hipY) * (.55 + .45 * held + .35 * run);

  const cos = Math.cos(angle);

  const sin = Math.sin(angle);

  const leg: IPart = {
    columns: 4,
    rows: 12,
    point(u, v) {
      const t = Math.max(0, Math.min(1, v / 44));

      const bow = Math.sin(Math.PI * t);

      const bend = stretch * (fore ? -7 : 10) * (1 + .025 * lift) * (1 - t) + (fore ? -2 : 4) * s * (1 - active);

      const width = pet.shape.legWidth * (1 - .21 * active * t + .05 * p.ParamGrow + .1 * sit * t) * (1 - (near ? .05 : .12) * run);

      const cap = (v - 44 * t) * (.76 + .14 * held);

      const normal = bow * bend + curve.bend(t) + u * width;

      return root(hipX + (ankle - hipX) * t + normal * cos - cap * sin, hipY + (y - hipY) * t + normal * sin + cap * cos);
    }
  };

  const turn = tilt + (fore ? 0 : s * 11) * (1 - active) + (hold.angle ?? s * 17) * reach + s * 157 * beg + s * 23 * feed;

  const scale = (ferret ? .72 : (fore ? .89 : .96)) * (1 - (near ? .04 : .15) * run);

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
    alpha: (leg.alpha ?? 1) * Math.max(hold.showPads ? reach : 0, beg, rest * (panda && fore ? .12 : .98), fore ? 0 : sit)
  };
}
