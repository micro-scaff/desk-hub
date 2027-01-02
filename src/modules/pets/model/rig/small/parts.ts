/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import type TKind from "../../TKind";
import head from "./head";
import leg from "./leg";

/**
 * 将绒球固定在兔子臀部，龙猫的长尾从根部向尾尖逐渐延迟，睡眠时贴地卷起。
 * @param kind 小宠物种。
 * @param result 本帧的图层表。
 * @param p 当前姿态。
 * @param root 小宠的根关节。
 * @returns {void} 无返回值。
 */
function tail(kind: TKind<"small">, result: Record<string, IPart>, p: Record<string, number>, root: IPart["point"]): void {
  const {
    ParamTail: wag, ParamRest: rest, ParamStretch: stretch, ParamRun: run
  } = p;

  const active = stretch + run;

  if (kind === "rabbit") {
    result.Tip_Cap = {
      point: joint(root, 63 - 25 * active, 191 - 37 * active + 10 * rest + 6 * wag + p.ParamBob, 9 * wag, .88 + .1 * p.ParamFluff)
    };
    result.TailLight = result.Tip_Cap;
  } else if (kind === "chinchilla") {
    const tail: IPart = {
      rows: 12,
      columns: 7,
      point(x, y) {
        const t = Math.max(0, (22 - y) / 118);

        const sway = t * 7 * wag + t * t * (11 * p.ParamTailTip + 6 * p.ParamTailLag);

        const lag = rest * 58 + 6 * wag + stretch * 16;

        return root(136 - 17 * active + x * (1 - .1 * active) + sway, 187 + p.ParamBob + y + t * lag - active * 22 + rest * 17);
      }
    };

    result.Base_Tail = tail;
    result.Tip_Cap = tail;
    result.TailLight = tail;
  }
}

/**
 * 按坐姿、侧向运动、伸展和侧卧的混合权重装配小宠的完整骨架。
 * @param p 合成后的动作和外观参数。
 * @param pet 物种定义。
 * @param toy 该物种独有的玩具图层装配方法。
 * @returns 图集各部件的坐标投影与透明度。
 */
export default function parts(
    p: Record<string, number>,
    pet: TPetDefinition<"rabbit" | "hamster" | "guinea-pig" | "chinchilla">,
    toy: (pose: Record<string, number>, parts: Record<string, IPart>, muzzle: IPart["point"]) => void
): Record<string, IPart> {
  const result: Record<string, IPart> = {};

  const chin = pet.anatomy === "chinchilla";

  const pig = pet.anatomy === "guinea-pig";

  const compact = pig || pet.anatomy === "hamster";

  const wheel = pet.motion.play === "hamster" ? p.ParamPlay : 0;

  const cross = pet.motion.play === "guinea-pig" ? p.ParamPlay : 0;

  const bath = pet.motion.play === "chinchilla" ? p.ParamPlay : 0;

  const zoom = 1 - .2 * wheel - .24 * cross - .1 * bath;

  const pivot = 180 - 60 * wheel + 56 * cross;

  const centerX = 128 + (p.ParamAcross ?? 0);

  const centerY = pivot + p.ParamJump - 4 * bath;

  const base = joint(undefined, centerX, centerY, p.ParamRock, zoom);

  const root = joint(base, -128, -pivot);

  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamBreath: breath, ParamGrow: grow
  } = p;

  const active = run + stretch;

  const walk = run - wheel;

  const center = chin ? 138 : 128;

  const height = pig ? 187 : 182;

  // 仓鼠与豚鼠腹部贴近地面，伸展时背部保持低平。
  const back = compact ? (pig ? 4 : 0) * active + 2 * stretch + 6 * walk : 11 * active + 2 * walk;

  const hip = joint(root, center + (110 - center) * active + 4 * walk - 10 * rest, height - back + 17 * rest + p.ParamBob, p.ParamPitch);

  const width = 1 + breath * .022 + grow * .06 + (compact ? .11 : .24) * active + .12 * rest;

  const fur: IPart = {
    rows: 7,
    columns: 7,
    point(x, y) {
      const arch = active * Math.max(0, 1 - (x / 45) ** 2) * Math.max(0, y) * (compact ? .08 : .16);

      return hip(x * width, y * (1 - .32 * rest - .17 * active + .14 * walk + .014 * breath) - 2 * grow - arch);
    }
  };

  result.Base_Body = fur;
  result.Belly_Body = fur;
  result.BodyLight = fur;

  for (const style of [
    "Patch",
    "Stripes",
    "Spots"
  ]) {
    result[`Ink_Back${style}`] = {
      ...fur,
      alpha: p[`Param${style}`],
      point(x, y) {
        return fur.point(x + p.ParamSeed * 5 * (1 - (x / 53) ** 2), y);
      }
    };
  }

  result.Chest_Bib = {
    point: joint(hip, 40 * active, 3 * breath, .8 * p.ParamPitch, .9 + .11 * p.ParamFluff - .24 * active)
  };
  result.Ruff = result.Chest_Bib;
  result.Shadow = {
    point: (x, y) => {
      return [
        center + (centerX - 128) + (x - 128) * (.82 + .12 * active + .08 * rest + .004 * p.ParamJump) * zoom,
        y
      ];
    },
    alpha: (.87 + .012 * p.ParamJump) * (1 - wheel - bath)
  };
  tail(pet.anatomy, result, p, root);
  const top = head(pet, result, p, root);

  // 从沙浴、跑轮或弹跳过渡到进食时，抓握位置要先从屏幕坐标转回肩膀的局部坐标。
  const local = joint(undefined, 128, pivot, -(p.ParamRock ?? 0), 1 / zoom);

  const grip: IPart["point"] = (x, y) => {
    const [
      u,
      v
    ] = top(x, y);

    return local(u - centerX, v - centerY);
  };

  for (const id of [
    "FL",
    "FR",
    "HL",
    "HR"
  ]) {
    leg(pet, id, result, p, root, grip);
  }

  toy(p, result, top);

  return result;
}
