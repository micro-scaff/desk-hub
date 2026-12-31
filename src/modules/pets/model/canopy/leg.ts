import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";
import placeLeg from "../limb";
import legCurve from "../legCurve";

type TPoint = [number, number];

const flight: Record<string, TPoint> = {
  FL: [
    55,
    144
  ],
  FR: [
    226,
    154
  ],
  HL: [
    22,
    222
  ],
  HR: [
    159,
    227
  ]
};

/**
 * 先求腕、踝和抓握点，再从肩髋连接到足端。滑翔膜和爪尖使用相同锚点。
 * @param pet 造型及动作模板。
 * @param id 前后足和近远侧。
 * @param p 动作参数。
 * @param parts 当前帧的零件。
 * @param root 身体根关节。
 * @param muzzle 口鼻关节。
 * @returns 局部坐标中的肩髋、腕踝锚点。
 */
export default function leg(pet: TPetDefinition<"canopy">, id: string, p: Record<string, number>, parts: Record<string, IPart>, root: IPart["point"], muzzle: IPart["point"]): [TPoint, TPoint] {
  const fore = id[0] === "F";

  const near = id[1] === "L";

  const s = near ? -1 : 1;

  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamPlay: play
  } = p;

  const active = run + stretch;

  const glide = p.ParamGlide ?? 0;

  const walk = run - glide;

  const sit = 1 - active - rest - play;

  // 远侧脚越过腹下时收向身体，近侧脚留在地面支撑。
  const fold = near ? 0 : 4 * active * (1 - active) * (fore ? 4 : 13);

  const lift = (p[`ParamLift${id}`] ?? 0) + fold;

  const step = p[`ParamStep${id}`] ?? 0;

  const pressure = p[`ParamPressure${id}`] ?? 0;

  const center = pet.anatomy === "sugar-glider" ? 136 : 146;

  const climbing = pet.motion.play === "sugar-glider";

  const climb = climbing ? play : 0;

  const wave = p.ParamStep ?? 0;

  const bat = fore && (!climbing || !near) ? Math.min(p.ParamReach, play) : 0;

  const hold = fore ? p.ParamFeed : 0;

  const rub = fore ? p.ParamGroom ?? 0 : 0;

  const [
    handX,
    handY
  ] = muzzle(s * (19 + 4 * rub), 45 - (15 + 8 * (p.ParamRub ?? 0)) * rub);

  const seatedX = center + s * (fore ? 17 : 44);

  const curledX = fore ? 146 + s * 36 + 6 * p.ParamRoll : 112 + s * 49 - 4 * p.ParamRoll;

  const climbX = fore ? 209 + s * 4 : 151 + s * 48;

  const playX = climbing ? climbX : (fore ? 134 + 17 * s : 135 + 44 * s);

  const climbY = fore ? 188 - s * 13 : 222;

  const playY = climbing ? climbY : (fore ? 198 : 226);

  const tapX = climbing ? 200 + p.ParamBallX : 155 + s * 31;

  const tapY = climbing ? 94 + p.ParamBallY - p.ParamJump : 178 - s * 8;

  const walkX = (fore ? 164 : 76) + s * 12;

  const stretchX = (fore ? 171 : 65) + s * 13;

  const [
    airX,
    airY
  ] = flight[id];

  const planted = near ? 228 : 222;

  const wind = (p.ParamWind ?? 0) * (fore ? 6 : -8);

  // 远侧后掌晚于前掌向外伸，收膜时先缩回腹下，给近侧腕部留出空间。
  const spread = id === "HR" ? glide ** 3 : glide;

  const footX = seatedX * (sit - hold - rub) + walkX * (run - spread) + stretchX * stretch + curledX * rest
    + playX * (play - bat) + tapX * bat + handX * (hold + rub) + airX * spread + step * (1 - spread);

  // 展膜时前爪先向两侧分开再上抬，收膜时先落下，避免从脸上穿过。
  const reach = fore ? glide * (.56 + .44 * glide) : glide;

  const footY = (fore ? 184 : 226) * (sit - hold - rub) + planted * (active - reach) + (fore ? 2 * walk : 0) + 226 * rest + airY * reach + wind - lift * (1 - glide)
    + playY * (play - bat) + tapY * bat + climb * wave * s * (fore ? 10 : -8) * (1 - bat) + (handY - p.ParamJump) * (hold + rub);

  const seatedHipX = center + s * (fore ? 30 : 36);

  const socket = (fore ? 148 : 75) + s * 6;

  const shoulder = socket + (fore ? 6 : 0) + .32 * step;

  const hipX = seatedHipX * sit + socket * stretch + shoulder * walk + ((fore ? 130 : 95) + s * (fore ? 24 : 22)) * glide +
     (fore ? 131 : 105) * rest + (climbing ? (fore ? 151 + s * 10 : 137 + s * 20) : seatedHipX - 12) * play;

  const slope = (shoulder - 115) * Math.sin(p.ParamPitch * Math.PI / 180);

  const hipY = (fore ? 170 : 191) * (sit + play) + ((fore ? 177 : 181) + slope - .17 * lift) * walk
    + (fore ? 157 : 185) * glide + (fore ? 181 : 161) * stretch + (fore ? 197 : 201) * rest + p.ParamBob;

  const turn = (p[`ParamTilt${id}`] ?? 0) * (1 - glide) + s * (fore ? 19 : 10) * (1 - active) + bat * s * 27 + s * glide * 33 + .74 * wind;

  const foot = joint(root, footX, footY, turn, fore ? .72 : .87);

  const span = (fore ? 52 : 47) - (near ? 0 : 4);

  const curve = legCurve(fore, span, footX - hipX, footY - hipY, walk, true);

  const shoulderPoint: TPoint = [
    hipX,
    footY - curve.height
  ];

  const bend = (fore ? -5 : 7) * stretch + s * (1 - active + glide) * 4;

  const paw: IPart = {
    point(x, y) {
      return foot(x, y + (13 - y) * (.11 * pressure + .092 * (active - glide)));
    }
  };

  placeLeg(parts, id, active, {
    paw,
    root,
    shoulder: shoulderPoint,
    ankle: [
      footX,
      footY
    ],
    section(x, t) {
      const width = (fore ? .79 : .86) * (1 + .06 * p.ParamGrow - .2 * t - .23 * glide);

      return x * width + curve.bend(t) + bend * Math.sin(Math.PI * t);
    }
  });
  parts[`Pads${id}`] = {
    ...paw,
    alpha: Math.max(fore ? bat : 0, rest, .78 * Math.max(0, glide * 4 - 3))
  };

  return [
    shoulderPoint,
    [
      footX,
      footY
    ]
  ];
}
