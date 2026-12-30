import type IPart from "./IPart";
import joint from "./joint";

/**
 * 转头时压缩远侧五官，眨眼时让瞳孔和高光一起跟随眼睑。
 * @param parts 本帧部件表。
 * @param p 当前表情与姿态参数。
 * @param dog 是否为狗。
 * @param skull 头部关节。
 * @returns {void} 无返回值。
 */
export default function face(parts: Record<string, IPart>, p: Record<string, number>, dog: boolean, skull: IPart["point"]): void {
  const {
    ParamAngleX: turn, ParamRun: run, ParamMouthOpenY: open, ParamTongue: tongue
  } = p;

  const center = joint(skull, 2 + 19 * turn + (dog ? 6 : 9) * run, 7 + 13 * p.ParamAngleY, 0, 1 - 0.07 * Math.abs(turn));

  const muzzle = joint(center, (dog ? 6 : 5) * turn, 0);

  parts.Cheeks = {
    point: center,
    alpha: 0.69 + 0.31 * p.ParamBlush
  };

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const eye = joint(
        center,
        s * ((dog ? 29 : 31) - 4 * Math.abs(turn)) - (s > 0 ? 6 * run : 0),
        0,
        0,
        1 - 0.12 * Math.max(0, turn * s) - (s > 0 ? 0.09 * run : 0)
    );

    const lid = p[`ParamEye${side}Open`];

    const lash: IPart = {
      alpha: Math.min(1, lid * 5),
      point: (x, y) => {
        return eye(x, 4 + (y - 4) * (0.03 + 0.97 * lid));
      }
    };

    const iris: IPart = {
      ...lash,
      point: (x, y) => {
        return lash.point(x + 2.6 * p.ParamEyeBallX, y + 1.9 * p.ParamEyeBallY);
      }
    };

    parts[`Lash${side}`] = lash;
    parts[`Eyes_Iris${side}`] = iris;
    parts[`Spark${side}`] = iris;
    parts[`Closed${side}`] = {
      point: (x, y) => {
        return eye(x, p.ParamRest > 0.5 ? 5 - y : y);
      },
      alpha: Math.max(0, 1 - 4.6 * lid)
    };
    parts[`Brow${side}`] = {
      point: (x, y) => {
        return eye(s * x, y - 2 * p.ParamSmile);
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
          return center(s * x * (1 - 0.16 * turn * s - (s > 0 ? 0.19 : 0.07) * run), y + 0.04 * (x - 38) * p.ParamBreath);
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
}
