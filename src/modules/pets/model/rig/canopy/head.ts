/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import type IToy from "./IToy";
import joint from "../joints/joint";
import eyes from "../joints/eyes";

/**
 * 用独立下颌关节带动食物和前爪，眼圈跟随视线所在的面部平面。
 * @param pet 物种定义。
 * @param p 动作和外观参数。
 * @param parts 本次绘制的图层表。
 * @param root 根关节。
 * @param toy 玩耍时的头部支点。
 * @returns 进食时随食物转动的抓握点，其他动作使用口鼻关节。
 */
export default function head(pet: TPetDefinition<"squirrel" | "sugar-glider">, p: Record<string, number>, parts: Record<string, IPart>, root: IPart["point"], toy: IToy): IPart["point"] {
  const {
    ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamPlay: play, ParamAngleX: turn
  } = p;

  const active = run + stretch;

  const glide = p.ParamGlide ?? 0;

  const glider = pet.anatomy === "sugar-glider";

  const center = glider ? 136 : 146;

  const seated = 1 - active - rest - play;

  const x = center * seated + 159 * active + 146 * rest + toy.headX * play - 14 * glide;

  const y = 119 * seated + 121 * run + 145 * stretch + 184 * rest + toy.headY * play + 12 * glide;

  const scale = p.ParamHeadScale * (1 - .22 * stretch - .13 * rest - .12 * play);

  const skull = joint(root, x + p.ParamHeadX, y + p.ParamHeadY, p.ParamAngleZ, scale);

  const puff = p.ParamPuff ?? 0;

  const breath = p.ParamBreath;

  const shape: IPart = {
    columns: 10,
    rows: 8,
    point(u, v) {
      const cheek = puff * Math.max(0, 1 - ((v - 19) / 30) ** 2);

      const width = .97 + .03 * p.ParamFluff + cheek * (glider ? .052 : .12);

      return skull(u * width + turn * 8 * (1 - (u / 85) ** 2), v + 3 * cheek);
    }
  };

  parts.Base_Head = shape;
  parts.Cream = shape;
  parts.Fleece = shape;

  if (glider) {
    parts.Ink_Blaze = shape;
  }

  for (const style of [
    "Stripes",
    "Spots",
    "Patch"
  ]) {
    parts[`Ink_${style}`] = {
      ...shape,
      alpha: p[`Param${style}`],
      point(u, v) {
        return shape.point(u + p.ParamSeed * 5 * (1 - (u / 75) ** 2), v + .047 * (v + 50) * p.ParamSeed * Math.sin(.07 * u));
      }
    };
  }

  const face = joint(skull, turn * 15 + 4 * (active - glide), 4 + 7 * p.ParamAngleY, 0, 1 - .06 * Math.abs(turn));

  const eyeSize = glider ? 1.29 : 1.014;

  const gap = glider ? 34 : 32;

  eyes(parts, p, joint(face, 0, 0, 0, eyeSize), gap / eyeSize);
  const sniff = p.ParamNose ?? 0;

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const far = Math.max(0, s * turn);

    const ear = p[`ParamEar${side}`] + p.ParamSpring * .52;

    const lean = s * (7 + 17 * ear + 24 * rest) - 17 * active;

    const pinna = joint(skull, s * (glider ? 48 : 44) + 5 * turn, -27, lean, 1 - .12 * far - .08 * rest);

    const flap: IPart = {
      rows: 6,
      columns: 3,
      point(u, v) {
        return pinna(s * (u + 7 * ear * (v / 57) ** 2), v);
      }
    };

    parts[`Base_Ear${side}`] = flap;
    parts[`Silk${side}`] = flap;
    parts[`Tuft${side}`] = {
      alpha: (glider ? .38 : .82) * p.ParamFluff,
      point(u, v) {
        return shape.point(s * u, v);
      }
    };
    const eye = joint(face, s * (gap - 4 * eyeSize * far), 0, 0, eyeSize * (1 - .14 * far));

    if (glider) {
      parts[`Ink_Mask${side}`] = {
        point(u, v) {
          return eye(s * u * (.98 - .23 * far), v * .92);
        },
        alpha: .79 - .33 * rest
      };
    }

    parts[`Brow${side}`] = {
      point(u, v) {
        return eye(s * u, v);
      },
      alpha: glider ? .37 : .78
    };
    parts[`Blush${side}`] = {
      point: joint(face, s * (46 - 9 * far + 4 * puff), (glider ? 21 : 17) - 2 * p.ParamSmile),
      alpha: .76 + .24 * p.ParamBlush
    };
    parts[`Whisker${side}`] = {
      alpha: .68 - .3 * rest,
      point(u, v) {
        return face(s * u * ((glider ? .82 : 1) - .23 * far - .11 * active - .13 * rest), v + .026 * (u - 26) * (sniff + breath) - 4 * rest);
      }
    };
  }

  const chew = p.ParamChew ?? 0;

  const muzzle = joint(face, 5 * turn, 2 + 1.38 * sniff + chew, 0, 1 - .11 * Math.abs(turn));

  const nose = joint(muzzle, 0, -sniff, 0, (glider ? 1.13 : 1.04) + .06 * sniff);

  parts.Muzzle = {
    point: muzzle
  };
  parts.Nose_Button = {
    point: nose
  };
  parts.NoseLight = {
    point: nose
  };
  parts.Mouth = {
    point(u, v) {
      return muzzle(u, 17 + (v - 17) * p.ParamMouthOpenY);
    },
    alpha: Math.min(1, p.ParamMouthOpenY * 5)
  };
  parts.Smile = {
    columns: 5,
    point(u, v) {
      return muzzle(u, v - Math.abs(u) * .31 * p.ParamSmile);
    }
  };
  parts.Teeth = {
    point: joint(muzzle, 0, 4, 0, .86),
    alpha: (glider ? .62 * p.ParamMouthOpenY : .95) * (1 - rest) * (1 - .72 * p.ParamFeed)
  };
  const tilt = p.ParamFoodTilt ?? 0;

  const sip = pet.motion.feed === "sugar-glider";

  const snack = joint(muzzle, 0, (sip ? 37 - 2 * chew : 22 + 2 * chew) + (p.ParamLowerFood ?? 0), tilt);

  parts.Treat = {
    point: snack,
    alpha: p.ParamFeed
  };

  if (sip) {
    parts.Tongue = {
      point(x, y) {
        return muzzle(x, 18 + y * p.ParamTongue);
      },
      alpha: Math.min(1, p.ParamTongue * 4)
    };
  }

  return p.ParamFeed > 0 ? joint(snack, 0, sip ? -27 : -22) : muzzle;
}
