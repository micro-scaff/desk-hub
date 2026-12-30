import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 驱动胸腹和尾巴，尾尖比尾根滞后，影子保持在地面上。
 * @param parts 本帧的部件表。
 * @param p 当前动作与外观。
 * @param pet 造型及动作模板。
 * @param root 随跳跃上下移动的根关节。
 * @returns {void} 无返回值。
 */
export default function body(parts: Record<string, IPart>, p: Record<string, number>, pet: TPetDefinition<"companion">, root: IPart["point"]): void {
  const dog = pet.anatomy === "dog";

  const {
    ParamRun: run, ParamRest: rest, ParamGrow: grow, ParamBreath: breath, ParamStretch: stretch
  } = p;

  const torso = joint(root, 122 - 3 * run, 179 - 20 * run - 13 * stretch + 24 * rest + p.ParamBob, p.ParamPitch);

  const seated = 1 - run - stretch - rest;

  const raised = (dog ? 0.62 : 1) * run + 0.48 * stretch;

  const lift = (dog ? 10 * run : 0) + 23 * raised;

  const tail: IPart = {
    columns: 6,
    rows: 11,
    point(x, y) {
      const t = Math.max(0, (17 - y) / 82);

      const wave = (dog ? 18 : 13) * p.ParamTail * t + (12 * p.ParamTailTip + 7 * p.ParamTailLag) * t * t;

      // 坐姿的尾巴沿地面向外绕，转为侧身时逐渐提起，避免尾尖藏在脸后。
      const curl = Math.sin(t * Math.PI);

      const swing = wave + 10 * run + 11 * t * rest + raised * (-12 - 11 * curl + 10 * t) - seated * (9 * t + 3 * curl);

      const drop = seated * (19 + (dog ? 2 : 8) * t + 2 * curl) + 40 * t * rest;

      return torso(x + swing, y + drop - t * (12 * p.ParamTail + lift) - Math.max(0, -x - 47) * run * 0.22);
    }
  };

  parts.Base_Tail = tail;
  parts.TailLight = tail;
  parts.Tip_Cap = tail;
  parts.Ink_Rings = {
    ...tail,
    alpha: p.ParamStripes
  };
  const width = 1.04 + 0.022 * breath + 0.15 * rest + 0.34 * run + 0.1 * grow + 0.24 * stretch;

  const height = 1.03 + 0.021 * breath - 0.4 * rest - 0.22 * run - 0.18 * stretch;

  const fur: IPart = {
    columns: 6,
    rows: 6,
    point(x, y) {
      const tuck = Math.max(0, 1 - (x / 48) ** 2) * Math.max(0, y / 53) * (14 * run + 10 * stretch);

      return torso(x * width + 6 * seated, y * height + breath - 3 * grow - tuck);
    }
  };

  parts.Base_Body = fur;
  parts.Belly_Body = fur;
  parts.BodyLight = fur;

  for (const type of [
    "Stripes",
    "Spots",
    "Patch"
  ]) {
    parts[`Ink_Back${type}`] = {
      ...fur,
      alpha: p[`Param${type}`],
      point(x, y) {
        return fur.point(x + (1 - Math.abs(x) / 61) * p.ParamSeed * 7, y);
      }
    };
  }

  parts.Chest_Bib = {
    columns: 4,
    rows: 4,
    point(x, y) {
      return torso(x * (0.85 + 0.16 * p.ParamFluff - 0.22 * (run + stretch)) + 8 + 36 * (run + stretch), y * (1 - 0.2 * rest) + 3 + 2 * breath);
    }
  };
  parts.Ruff = parts.Chest_Bib;
  const ground = joint(undefined, 0, 0);

  // 身体离地时地面阴影变小变淡，伸展和侧卧时铺开。
  const spread = 0.83 + 0.16 * (run + stretch + rest) + 0.04 * grow + 0.006 * p.ParamJump;

  parts.Shadow = {
    point: (x, y) => {
      return [
        128 + (x - 130) * spread,
        237 + (y - 237) * (1 + 0.01 * p.ParamJump)
      ];
    },
    alpha: 0.94 + 0.021 * p.ParamJump
  };
  parts.Bowl = {
    point: ground,
    alpha: p.ParamFeed
  };

  if (pet.motion.play === "dog") {
    return;
  }

  parts.BallShadow = {
    point: joint(undefined, 186 + 44 * p.ParamBallX, 240, 0, 1 - 0.42 * p.ParamBallY),
    alpha: p.ParamPlay * (0.85 - 0.72 * p.ParamBallY)
  };
  parts.Ball = {
    point: joint(undefined, 186 + 44 * p.ParamBallX, 222 - 85 * p.ParamBallY, 100 * (1 - p.ParamBallX)),
    alpha: p.ParamPlay
  };
}
