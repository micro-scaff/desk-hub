import type TPetDefinition from "../../species/TPetDefinition";
import type IPart from "../rig/IPart";
import joint from "../rig/joint";

/**
 * 转头时压缩远侧五官，眨眼时让瞳孔和高光一起跟随眼睑。
 * @param parts 本帧部件表。
 * @param p 当前表情与姿态参数。
 * @param pet 造型及动作模板。
 * @param skull 头部关节。
 * @returns {void} 无返回值。
 */
export default function face(parts: Record<string, IPart>, p: Record<string, number>, pet: TPetDefinition<"companion">, skull: IPart["point"]): void {
  const dog = pet.anatomy === "dog";

  const {
    ParamAngleX: turn, ParamRun: run, ParamMouthOpenY: open, ParamTongue: tongue
  } = p;

  const center = joint(skull, 1 + 19 * turn + (dog ? 7 : 9) * run, 9 + 13 * p.ParamAngleY, 0, 1 - 0.06 * Math.abs(turn));

  const muzzle = joint(center, (dog ? 6 : 5) * turn, (dog ? 3 : 1) + 2 * run, 1.5 * turn, 1 - 0.09 * Math.abs(turn));

  parts.Cheeks = {
    columns: 6,
    point(x, y) {
      return center(x - (turn * 15 + run * 7) * (x / 64) ** 2, y - 2 * p.ParamSmile);
    },
    alpha: 0.75 + 0.25 * p.ParamBlush
  };

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const eye = joint(
        center,
        s * ((dog ? 30 : 32) - 3 * Math.abs(turn)) - (s > 0 ? 5 * run : 0),
        0,
        0,
        1.04 - 0.14 * Math.max(0, turn * s) - (s > 0 ? 0.09 * run : 0)
    );

    const lid = Math.max(0, Math.min(1, p[`ParamEye${side}Open`]));

    const arch = (x: number): number => {
      return (x * x / 30 - 1.5) * (1 - 2 * p.ParamRest) + 5 * p.ParamRest;
    };

    const visible = Math.min(1, lid * 6);

    const lash: IPart = {
      columns: 8,
      alpha: visible,
      point: (x, y) => {
        return eye(x, y * lid + arch(x) * (1 - lid));
      }
    };

    // 将被眼睑遮住的网格行收在睑缘，保留瞳孔和高光的圆形。
    const iris: IPart = {
      ...lash,
      rows: 12,
      point: (x, y) => {
        const u = x + 2.1 * p.ParamEyeBallX;

        const v = y + 1.6 * p.ParamEyeBallY;

        const middle = arch(u) * (1 - lid);

        const radius = (13 + 4 * lid) * lid;

        return eye(u, Math.min(middle + radius, Math.max(middle - radius, v)));
      }
    };

    parts[`Lash${side}`] = lash;
    parts[`Eyes_Iris${side}`] = iris;
    parts[`Spark${side}`] = iris;
    parts[`Closed${side}`] = {
      columns: 8,
      point: (x, y) => {

        // 用离当前姿态最近的弧线作基准，完全睡着时直接镜像原笔触。
        const bend = p.ParamRest > 0.5 ? 5 - y : y;

        const offset = p.ParamRest > 0.5 ? p.ParamRest - 1 : p.ParamRest;

        return eye(x, bend + offset * (8 - x * x / 15));
      },
      alpha: 1 - Math.min(1, lid * 3)
    };
    parts[`Brow${side}`] = {
      point: (x, y) => {
        return eye(s * x, y - 2 * p.ParamSmile + 4 * (1 - lid));
      },
      alpha: dog ? 0.12 : 1
    };

    if (dog) {
      parts[`Biscuit${side}`] = {
        point: (x, y) => {
          return eye(s * x, y);
        }
      };
    } else {
      parts[`Whisker${side}`] = {
        point: (x, y) => {
          const length = 1 - 0.16 * turn * s - (s > 0 ? 0.19 : 0.07) * run - 0.12 * p.ParamRest;

          return center(s * x * length, y + (x - 38) * (0.04 * p.ParamBreath - 0.09 * p.ParamRest));
        }
      };
    }
  }

  parts.Bib = {
    point: muzzle
  };
  parts.Nose_Button = {
    point: muzzle
  };
  parts.Smile = {
    columns: 6,
    rows: 3,
    point: (x, y) => {
      return muzzle(x, y - Math.abs(x) * 0.26 * p.ParamSmile);
    }
  };
  parts.Mouth = {
    alpha: Math.min(1, open * 5),
    point: (x, y) => {
      return muzzle(x, 16 + (y - 16) * open);
    }
  };
  parts.Tongue = {
    alpha: Math.min(1, tongue * 5),
    rows: 4,
    point: (x, y) => {
      return muzzle(x + (y - 18) ** 2 * 0.004 * tongue, 17 + (y - 17) * tongue);
    }
  };

  if (pet.motion.play === "dog") {
    const [
      lipX,
      lipY
    ] = muzzle(0, 21);

    const distance = p.ParamBallX;

    const x = lipX + 9 + (220 - lipX - 9) * distance;

    const y = lipY + 7 + (218 - lipY - 7) * distance - 19 * p.ParamBallY;

    parts.Disc = {
      point: joint(undefined, x, y, p.ParamAngleZ * (1 - distance) - 19 * p.ParamBallY),
      alpha: p.ParamPlay
    };
    parts.BallShadow = {
      point: joint(undefined, x, 240, 0, .85 + .32 * distance),
      alpha: p.ParamPlay * (.35 + .42 * distance + .008 * p.ParamJump)
    };
  }

  if (pet.motion.feed === "dog") {
    parts.Kibble = {
      point: joint(muzzle, 5, 21, 28 * (p.ParamChew ?? 0)),
      alpha: p.ParamChew ?? 0
    };
  }
}
