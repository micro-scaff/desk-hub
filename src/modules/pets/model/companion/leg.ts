import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import legCurve from "../legCurve";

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

  const standing = (fore ? (dog ? 161 : 163) : 69) + side * 5;

  const plant = p[`ParamPlant${id}`] ?? run;

  const contact = plant + stretch;

  const ground = near ? 228 : 219 + 3 * plant;

  const seated = fore ? 130 + side * (dog ? 21 : 20) : 129 + side * 54;

  const footX = seated + (standing - seated) * plant + travel;

  const floor = (fore ? 228 : 221) * (1 - contact) + ground * contact + (fore ? 0 : 3) * rest;

  const footY = floor - raised;

  const shoulder = fore ? 130 + side * 26 : 129 + side * 46;

  const drive = p[`Param${fore ? "Shoulder" : "Hip"}${id[1]}`] ?? 0;

  const pivot = (fore ? 155 : 76) + side * 6 + .07 * travel + (fore ? 13 : 6) * drive;

  const bow = fore ? 137 + 16 * side : 77 + 9 * side;

  const hipX = shoulder * (1 - standingWeight) + pivot * run + bow * stretch;

  const pitch = Math.sin(p.ParamPitch * Math.PI / 180);

  const socket = (fore ? 159 - 6 * run + 27 * rest : 184 - 33 * run + 9 * rest)
    + p.ParamBob + (fore ? 23 : -33) * stretch + ((pivot - 119) * pitch - (fore ? .68 : .57) * raised) * run;

  const reach = footX - 2 * contact - 2 * plant - hipX;

  const span = (fore ? 79 : 82) - (near ? 0 : 6);

  const tilt = p[`ParamTilt${id}`] ?? 0;

  const flex = p[`ParamFlex${id}`] ?? 0;

  const curve = legCurve(fore, span, reach, footY - socket, run, false, flex);

  const drop = curve.height;

  const hipY = footY - drop;

  // 以肩腕或髋踝连线为轴，横截面始终垂直于轴线。水平伸爪时仍保留完整的腕部厚度。
  const length = Math.max(1, Math.hypot(reach, drop));

  const across = drop / length;

  const rise = -reach / length;

  const limb: IPart = {
    columns: 4,
    rows: 14,
    point(x, y) {
      const t = Math.max(0, Math.min(1, y / 63));

      const mid = Math.sin(Math.PI * t);

      const knee = mid * (1 - t);

      const hock = Math.sin(2 * Math.PI * t);

      // 坐姿的肘部略向外，腕部内收。拍球时先屈肘再伸掌。
      const sit = fore ? side * (1.4 * hock + mid) - raised * 0.21 * mid : side * 2 * mid;

      const bend = curve.bend(t) + stretch * (fore ? -4 * mid : 8 * knee + 5 * hock) + (1 - standingWeight) * sit;

      // 蹲坐时后腿折叠，膝部最宽。站起时沿足跟逐渐收细。
      const haunch = 1.24 - 0.2 * t + 0.73 * Math.exp(-(((t - 0.61) / 0.23) ** 2));

      const width = fore ? 1.05 - 0.28 * t * standingWeight : haunch * (1 - standingWeight) + (1.36 - 0.6 * t) * standingWeight;

      const thickness = width * (1 + 0.06 * grow + (dog ? 0.04 * run : 0) + 0.09 * t * run);

      const offset = x * thickness + bend - .1 * reach * mid * t * stretch;

      const position = y / 63;

      return root(hipX + reach * position + across * offset, hipY + drop * position + rise * offset);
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

  const spread = side * (fore ? 3 : 15) * (1 - contact);

  const heel = 4 * plant;

  const paw = joint(root, footX - heel, footY, tilt + spread, 1 - (dog ? .15 : .19) * contact);

  // 压缩以脚底为轴心，不改变着地期间的水平位移。
  const squash = (dog ? 0.12 : 0.16) * contact + 0.1 * pressure + 0.1 * stretch;

  const toes: IPart = {
    columns: 4,
    rows: 3,
    point: (x, y) => {

      // 转向侧面时脚背向趾尖逐渐收低，趾缝前移。收腕和伸掌共用同一掌根。
      const toe = Math.max(0, Math.min(1, (x + 9) / 26));

      const forward = (1 + .18 * y) * contact + plant * (3.6 * (1 - (x / 20) ** 2) + .12 * y);

      return paw(x + heel + forward, y + (14 - y) * (squash + .19 * toe * plant));
    }
  };

  parts[`Paws_Foot${id}`] = toes;
  parts[`PawLight${id}`] = toes;

  // 远侧前掌和前腿一起移到胸后，不能只遮住小腿，让脚掌浮在胸口。
  if (id === "FR") {
    parts.Paws_FootFrontFR = {
      ...toes,
      alpha: 1 - standingWeight
    };
    parts.PawLightFrontFR = parts.Paws_FootFrontFR;
    toes.alpha = standingWeight;
  }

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
    point: joint(undefined, footX, floor + 13 - 2 * standingWeight),
    alpha: Math.max(0, 1 - (raised - p.ParamJump) / 18) * (0.68 + (near ? 0.22 : -0.18) * standingWeight)
  };
}
