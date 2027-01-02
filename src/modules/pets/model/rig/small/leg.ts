/** 为兔子、仓鼠、豚鼠和龙猫投影足掌，按活动类型解算肩腕与膝部。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import placeLeg from "../joints/limb";
import legCurve from "../joints/legCurve";

/**
 * 拟合前臂与后膝，落地时以脚底为支点；进食时前爪跟随口鼻捧住食物。
 * @param pet 物种定义。
 * @param id 当前脚的前后、左右代号。
 * @param result 本帧图层表。
 * @param p 姿态及步相。
 * @param root 根关节。
 * @param mouth 口鼻关节。
 * @returns {void} 无返回值。
 */
export default function leg(pet: TPetDefinition<"rabbit" | "hamster" | "guinea-pig" | "chinchilla">, id: string, result: Record<string, IPart>, p: Record<string, number>, root: IPart["point"], mouth: IPart["point"]): void {
  const fore = id.startsWith("F");

  const near = id.endsWith("L");

  const side = near ? -1 : 1;

  const bunny = pet.anatomy === "rabbit";

  const chin = pet.anatomy === "chinchilla";

  const hamster = pet.anatomy === "hamster";

  const pig = pet.anatomy === "guinea-pig";

  const tiny = hamster || chin;

  const compact = hamster || pig;

  const {
    ParamRun: run, ParamRest: rest, ParamFeed: feed, ParamStretch: stretch
  } = p;

  const active = run + stretch;

  const center = pet.head.x;

  // 远侧脚越过腹下时收向身体，近侧脚留在地面支撑。
  const fold = near ? 0 : 4 * active * (1 - active) * (fore ? 4 : 13);

  const lift = (p[`ParamLift${id}`] ?? 0) + fold;

  const travel = p[`ParamStep${id}`] ?? 0;

  const tilt = p[`ParamTilt${id}`] ?? 0;

  const pressure = p[`ParamPressure${id}`] ?? 0;

  const sit = 1 - active - rest;

  const wheel = pet.motion.play === "hamster" ? p.ParamPlay : 0;

  const walk = run - wheel;

  const hold = fore ? feed : 0;

  const groom = fore ? p.ParamGroom ?? 0 : 0;

  const seated = fore ? (tiny ? 19 : 22) : (tiny ? 43 : 56);

  const pos = center + side * seated;

  const ground = near ? 228 : (compact ? 223 : 220);

  const hands = chin ? 192 : 202;

  const sitY = fore ? (tiny ? hands : 228) : 226;

  // 短步时左右掌交替越过，跳步时两掌几乎并行，落点需错开。
  const base = pig ? (fore ? 169 : 70) : (fore ? 164 : 75);

  const planted = base * run + side * ((compact ? 1 : 12) * walk + 9 * wheel);

  const reach = (fore ? 172 : 56) + side * 15 + (compact && !fore ? 13 : 0);

  const curled = fore ? 145 + side * 38 + 8 * p.ParamRoll : 114 + side * 45 - 5 * p.ParamRoll;

  const [
    handX,
    handY
  ] = mouth(side * (pet.motion.feed === "guinea-pig" ? 19 : 16), 44 + side * (p.ParamSort ?? 0));

  const targetX = pos * (sit - hold) + planted + reach * stretch + curled * rest + travel + handX * hold;

  // 跑轮的内径相当于局部坐标 121，脚掌沿内圈曲面接触。
  const rim = wheel * (121 - Math.sqrt(Math.max(0, 121 ** 2 - (targetX - 128) ** 2)));

  const rear = bunny ? 1.04 : .83;

  const size = fore ? (tiny ? .69 : .85) : rear;

  // 足掌绕脚底压缩，补齐不同掌高，让同侧前后掌踩在同一平面。
  const targetY = sitY * (sit - hold) + ground * active + (11 - 13 * size) * walk + 227 * rest - lift + handY * hold - rim;

  const rub = p.ParamRub ?? 0;

  // 掌心相对脸颊定位，偏头时依然贴着耳根。另一只前爪留在胸前或地面。
  const scratch = fore ? Math.max(0, side * (p.ParamScratch ?? 0)) : 0;

  const cheek = scratch ? mouth(side * (57 + 4 * rub), 11 - 13 * rub) : undefined;

  const footX = targetX + (handX - targetX + side * (4 + 6 * rub)) * groom + ((cheek?.[0] ?? targetX) - targetX) * scratch;

  const footY = targetY + (handY - targetY - 14 - 13 * rub) * groom + ((cheek?.[1] ?? targetY) - targetY) * scratch;

  const socket = center + side * (fore ? (tiny ? 31 : 25) : (tiny ? 39 : 47));

  const baseX = (fore ? 150 + 11 * stretch : 71) + 4 * walk + side * 6;

  const shoulder = baseX + (compact ? .33 : .12 + .18 * walk) * travel + (pig ? (fore ? 7 : -5) * walk : 0);

  // 快走时短腿会迈出更长的步子，肩髋随足端前送，限制前臂和小腿的拉伸。
  const dx = footX - shoulder;

  const follow = compact ? Math.sign(dx) * Math.max(0, Math.abs(dx) - 18) * walk : 0;

  const hipX = socket * sit + shoulder * active + (fore ? 131 : 109) * rest + follow;

  // 肩髋随背部俯仰，抬脚时屈膝，落脚时保持足底沿地面行进。
  const slope = (shoulder - 114) * Math.sin(p.ParamPitch * Math.PI / 180) * walk;

  const high = (fore ? 177 : 180) * run + (fore ? 186 : 161) * stretch - .16 * lift * walk;

  const low = (fore ? 181 : 184) * run + 4 * walk + (fore ? 191 : 185) * stretch - .23 * lift * active;

  const hipY = (fore ? 177 : 189) * sit + p.ParamBob - rim * .48 + (compact ? low : high) + slope + (fore ? 199 : 200) * rest;

  const turn = tilt + (fore ? (tiny ? side * 22 : -side * 4) : side * 12) * (1 - active) + wheel * (128 - targetX) * .5 + side * groom * 20;

  const foot = joint(root, footX, footY, turn, size);

  // 前肘向后屈，后膝向前折。肩腕距离缩短时加深弧度，蹬地时自然伸直。
  const span = (compact ? 43 : 49) + (fore ? 2 : -2) - (near ? 0 : 5);

  const legShape = legCurve(fore, span, footX - hipX, footY - hipY, walk, true);

  const paw: IPart = {
    point(x, y) {
      return foot(x * (1 + (bunny && !fore ? .15 * stretch : 0)), y + (13 - y) * (.09 * pressure + .12 * active));
    }
  };

  placeLeg(result, id, active, {
    paw,
    root,
    shoulder: [
      hipX,
      footY - legShape.height
    ],
    ankle: [
      footX,
      footY
    ],
    section(x, t) {
      const bow = Math.sin(Math.PI * t);

      const step = fore ? -(8 + .45 * lift) * bow * (1 - t) : (9 + lift * .3) * bow * (1 - t) + 3 * Math.sin(2 * Math.PI * t);

      const curve = legShape.bend(t) + (stretch + wheel) * step * (compact ? .44 : 1) + side * bow * (fore ? 4 : 3) * (1 - active);

      const taper = compact && !fore ? .22 : 0;

      const slim = compact ? .03 : (fore ? .08 : .14);

      const width = (fore ? (tiny ? .8 : .96) : 1.02) * (1 + .06 * p.ParamGrow - active * (taper + .21 * t) - slim * walk);

      return x * width + curve;
    }
  });

  if (scratch + groom > .3) {
    result[`Base_Leg${id}`].depth = 1;
    result[near ? "Paws_FootFL" : "Paws_FootFrontFR"].depth = 2;
  }

  if (!bunny) {
    result[`Pads${id}`] = {
      ...paw,
      alpha: Math.max(rest, pet.motion.play === "guinea-pig" ? .76 * p.ParamPlay * Math.min(1, lift / 12) : 0)
    };
  }
}
