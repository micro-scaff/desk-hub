import type IPart from "./IPart";
import joint from "./joint";

/**
 * 驱动胸腹和尾巴，尾尖比尾根滞后，影子保持在地面上。
 * @param parts 本帧的部件表。
 * @param p 当前动作与外观。
 * @param dog 是否为狗。
 * @param root 随跳跃上下移动的根关节。
 * @returns {void} 无返回值。
 */
export default function body(parts: Record<string, IPart>, p: Record<string, number>, dog: boolean, root: IPart["point"]): void {
  const {
    ParamRun: run, ParamRest: rest, ParamGrow: grow, ParamBreath: breath, ParamStretch: stretch
  } = p;

  const torso = joint(root, 122 - 3 * run, 179 - 17 * run - 13 * stretch + 24 * rest + p.ParamBob, p.ParamPitch);

  const tail: IPart = {
    columns: 6,
    rows: 11,
    point(x, y) {
      const t = Math.max(0, (17 - y) / 82);

      const wave = (dog ? 18 : 13) * p.ParamTail * t + (12 * p.ParamTailTip + 7 * p.ParamTailLag) * t * t;

      const raised = (dog ? 0.62 : 1) * run + 0.48 * stretch;

      const swing = wave + 9 * run + 13 * t * rest + raised * (-13 - 12 * Math.sin(t * Math.PI) + 10 * t);

      const lift = (dog ? 10 * run : 0) + 23 * raised;

      return torso(x + swing, y + t * (40 * rest - 9 * p.ParamTail - lift) - Math.max(0, -x - 47) * run * 0.22);
    }
  };

  parts.Base_Tail = tail;
  parts.TailLight = tail;
  parts.Tip_Cap = tail;
  parts.Ink_Rings = {
    ...tail,
    alpha: p.ParamStripes
  };
  const width = 1 + 0.036 * breath + 0.19 * rest + 0.35 * run + 0.1 * grow + 0.28 * stretch;

  const height = 1 + 0.024 * breath - 0.35 * rest - 0.22 * run - 0.15 * stretch;

  const fur: IPart = {
    columns: 6,
    rows: 6,
    point(x, y) {
      const tuck = 10 * Math.max(0, 1 - (x / 48) ** 2) * Math.max(0, y / 53) * (run + stretch);

      return torso(x * width, y * height + breath - 3 * grow - tuck);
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
      return torso(x * (0.87 + 0.13 * p.ParamFluff - 0.22 * (run + stretch)) + 7 + 35 * (run + stretch), y * (1 - 0.2 * rest) + 3 * breath);
    }
  };
  parts.Ruff = parts.Chest_Bib;
  const ground = joint(undefined, 0, 0);

  parts.Shadow = {
    point: ground,
    alpha: 0.87 + 0.012 * p.ParamJump
  };
  parts.Bowl = {
    point: ground,
    alpha: p.ParamFeed
  };
  parts.Ball = {
    point: joint(undefined, 186 + 44 * p.ParamBallX, 222 - 85 * p.ParamBallY, 100 * (1 - p.ParamBallX)),
    alpha: p.ParamPlay
  };
}
