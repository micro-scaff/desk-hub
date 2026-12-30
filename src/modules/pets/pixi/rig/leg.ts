import type IPart from "./IPart";
import joint from "./joint";

/**
 * 以足掌为末端约束，前肘向后收，后膝向前、跗关节向后弯曲。
 * @param parts 本帧部件表。
 * @param p 当前动作及生长阶段。
 * @param dog 是否使用较厚的犬腿和爪掌。
 * @param root 角色根关节。
 * @param id 前后与左右脚代号。
 * @returns {void} 无返回值。
 */
export default function leg(parts: Record<string, IPart>, p: Record<string, number>, dog: boolean, root: IPart["point"], id: string): void {
  const fore = id.startsWith("F");

  const near = id.endsWith("L");

  const side = near ? -1 : 1;

  const {
    ParamRun: run, ParamRest: rest, ParamGrow: grow, ParamStretch: stretch
  } = p;

  const standingWeight = run + stretch;

  const travel = p[`ParamStep${id}`] ?? 0;

  const raised = p[`ParamLift${id}`] ?? 0;

  const pressure = p[`ParamPressure${id}`] ?? 0;

  const standing = (fore ? (dog ? 169 : 170) : (dog ? 70 : 69)) + side * 5;

  const ground = near ? 228 : 219;

  const seated = fore ? 132 + side * 22 : 124 + side * 51;

  const footX = seated + (standing - seated) * run + travel;

  const footY = (fore ? 227 : 218) * (1 - standingWeight) + ground * standingWeight - raised + (fore ? 1 : 6) * rest;

  const shoulder = fore ? 130 + side * 23 : 123 + side * 36;

  const push = fore ? 4 * (p[`ParamShoulder${id[1]}`] ?? 0) : 0;

  const pivot = (fore ? 158 : 78) + side * 5 + 0.13 * travel + push;

  const bow = fore ? 137 + 16 * side : 77 + 9 * side;

  const hipX = shoulder * (1 - standingWeight) + pivot * run + bow * stretch;

  const hipY = (fore ? 159 + 5 * run : 166 - 3 * run) + 27 * rest + p.ParamBob + (fore ? 23 : -15) * stretch;

  const reach = footX - 3 * standingWeight - hipX;

  const limb: IPart = {
    columns: 4,
    rows: 11,
    point(x, y) {
      const t = Math.max(0, Math.min(1, y / 63));

      const mid = Math.sin(Math.PI * t);

      const knee = mid * (1 - t);

      const hock = Math.sin(2 * Math.PI * t);

      const stride = fore
        ? -knee * (11 + raised * 0.6)
        : knee * (9 + raised * 0.2) + hock * ((dog ? 4 : 3.4) + travel * 0.03 + raised * 0.11);

      const sit = mid * ((fore ? -1 : 1) * (3 + raised * 0.31) + (fore ? 0 : side * 10));

      const bend = run * stride + stretch * (fore ? -4 * mid : 8 * knee + 5 * hock) + (1 - standingWeight) * sit;

      const taper = fore ? 0.13 * t : 0.12 + 0.44 * t;

      const width = ((fore ? 1 : 1.39) - taper * standingWeight) * (1 + 0.07 * grow + (dog ? 0.05 * run : 0));

      return root(hipX + reach * t + bend + x * width, hipY + ((footY - 3 * standingWeight - hipY) * y) / 63 - (x * reach * mid * standingWeight) / 120);
    }
  };

  // 侧身时远侧前腿移至腹部后方。前后两层共用同一条骨骼。
  if (id === "FR") {
    parts.Base_LegFarFR = {
      ...limb,
      alpha: standingWeight
    };
    parts.ShinFarFR = parts.Base_LegFarFR;
    limb.alpha = 1 - standingWeight;
  }

  parts[`Base_Leg${id}`] = limb;
  parts[`Shin${id}`] = limb;

  if (near) {
    parts[`Joint${id}`] = {
      ...limb,
      alpha: 1 - standingWeight
    };
  }

  const paw = joint(root, footX, footY, p[`ParamTilt${id}`] ?? 0, 1 - (dog ? 0.15 : 0.19) * standingWeight);

  // 压缩以脚底为轴心，不改变着地期间的水平位移。
  const squash = (dog ? 0.1 : 0.15) * standingWeight + 0.1 * pressure + 0.1 * stretch;

  const toes: IPart = {
    point: (x, y) => {
      return paw(x + 0.12 * y * standingWeight, y + (13 - y) * squash);
    }
  };

  parts[`Paws_Foot${id}`] = toes;
  parts[`PawLight${id}`] = toes;

  if (!near) {
    parts[`PawShade${id}`] = {
      ...toes,
      alpha: 0.21 * standingWeight
    };
  }

  parts[`Pads${id}`] = {
    ...toes,
    alpha: fore ? Math.max(Math.abs(p.ParamRoll), near ? 0 : p.ParamReach) : 1 - standingWeight
  };
  parts[`Contact${id}`] = {
    point: joint(undefined, footX, ground + 10),
    alpha: standingWeight * (1 - raised / 26) * (near ? 0.9 : 0.5)
  };
}
