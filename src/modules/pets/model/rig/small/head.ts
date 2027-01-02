/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import eyes from "../joints/eyes";

/**
 * 带动耳廓、颊囊、口鼻和视线，返回口鼻关节供吃东西时校准爪位。
 * @param pet 物种定义。
 * @param result 本帧的图层表。
 * @param p 姿态和花纹参数。
 * @param root 根关节。
 * @returns 口鼻关节投影。
 */
export default function head(pet: TPetDefinition<"rabbit" | "hamster" | "guinea-pig" | "chinchilla">, result: Record<string, IPart>, p: Record<string, number>, root: IPart["point"]): IPart["point"] {
  const spec = pet.head;

  const rabbit = pet.anatomy === "rabbit";

  const hamster = pet.anatomy === "hamster";

  const chin = pet.anatomy === "chinchilla";

  const pig = pet.anatomy === "guinea-pig";

  const {
    ParamAngleX: turn, ParamRun: run, ParamStretch: stretch, ParamRest: rest, ParamFeed: feed, ParamPlay: play
  } = p;

  const active = run + stretch;

  // 跑轮沿用轮内坐标；地面行走时只前送头颈，给宽脸颊留出侧向余量。
  const wheel = hamster ? play : 0;

  const walk = run - wheel;

  const center = spec.x + (159 - spec.x) * active + (143 - spec.x) * rest - 6 * play - (pig ? 8 : 4) * walk;

  const height = spec.y + ((rabbit ? 136 : 130) - spec.y) * walk + (143 - spec.y) * wheel + (151 - spec.y) * stretch + (184 - spec.y) * rest;

  const scale = p.ParamHeadScale * (1 - .2 * (stretch + wheel) - .13 * rest - .085 * play);

  const skull = joint(root, center + p.ParamHeadX, height + p.ParamHeadY, p.ParamAngleZ, scale);

  const puff = p.ParamPuff ?? 0;

  const sniff = p.ParamNose ?? 0;

  const chew = p.ParamChew ?? 0;

  const shape: IPart = {
    columns: 10,
    rows: 8,
    point(x, y) {
      const cheek = Math.max(0, 1 - ((y - 16) / 33) ** 2);

      const width = .975 + .025 * p.ParamFluff + cheek * (puff * (hamster ? .1 : .055) + (p.ParamCheek ?? 0) * x / 104);

      return skull(x * width + turn * 8 * (1 - (x / 86) ** 2), y + cheek * 2 * puff);
    }
  };

  result.Base_Head = shape;
  result.Mask = shape;
  result.Fleece = shape;

  for (const style of [
    "Patch",
    "Spots",
    "Stripes"
  ]) {
    result[`Ink_${style}`] = {
      ...shape,
      alpha: p[`Param${style}`],
      point(x, y) {
        return shape.point(x + 5 * p.ParamSeed * (1 - (x / 77) ** 2), y + Math.sin(x * .066) * .05 * (y + 56) * p.ParamSeed);
      }
    };
  }

  const face = joint(skull, turn * 17 + 7 * active, 3 + p.ParamAngleY * 9, 0, 1 - .06 * Math.abs(turn));

  eyes(result, p, joint(face, 0, 0, 0, spec.eye), spec.gap / spec.eye);

  for (const side of [
    "L",
    "R"
  ]) {
    const s = side === "L" ? -1 : 1;

    const far = Math.max(0, s * turn);

    const recoil = p[`ParamEar${side}`] + .6 * p.ParamSpring;

    // 从侧卧切到抚摸时，长耳的回弹和外翻会叠加，缓和耳尖过大的偏转。
    const ear = rabbit ? .85 * Math.tanh(1.18 * recoil) : recoil;

    const lean = rabbit ? s * (13 + 39 * rest + 23 * ear) - 35 * active : s * (8 + 16 * ear + 13 * rest) - 10 * active;

    const base = joint(skull, s * spec.ear + turn * 5, spec.top, lean, 1 - far * .13 - .1 * rest);

    const pinna: IPart = {
      rows: 7,
      columns: 4,
      point(x, y) {
        const lift = rabbit ? Math.max(0, -y / 92) : 0;

        return base(s * (x + 15 * ear * lift * lift), y + lift * (3 + lift * play * 8));
      }
    };

    result[`Base_Ear${side}`] = pinna;
    result[`Silk${side}`] = pinna;
    result[`Tuft${side}`] = {
      alpha: p.ParamFluff * (chin ? .91 : .57),
      point: (x, y) => {
        return shape.point(s * (x - (chin || rabbit ? 5 : 0)), y);
      }
    };
    const eye = joint(face, s * spec.gap - 4 * s * far, 0, 0, spec.eye * (1 - .14 * far));

    result[`Brow${side}`] = {
      point: (x, y) => {
        return eye(s * x, y);
      },
      alpha: rabbit ? p[`ParamEye${side}Open`] : .72
    };
    result[`Blush${side}`] = {
      point: joint(face, s * (44 + (hamster ? 6 : 0) + 3 * puff - 9 * far), 15 - 2 * p.ParamSmile),
      alpha: .73 + .27 * p.ParamBlush
    };
    result[`Whisker${side}`] = {
      point: (x, y) => {
        return face(s * x * ((rabbit ? .84 : 1) - .24 * far - .1 * active - .16 * rest), y + .02 * (x - 27) * (sniff + p.ParamBreath) - 5 * rest);
      },
      alpha: 1 - .38 * rest
    };
  }

  const muzzle = joint(face, 5 * turn + (p.ParamJaw ?? 0), 1 + 1.7 * sniff + chew, 0, 1 - .13 * Math.abs(turn));

  const nose = joint(muzzle, 0, -sniff, 0, (pig ? 1.05 : .97) + .055 * sniff);

  result.Muzzle = {
    point: muzzle
  };
  result.Nose_Button = {
    point: nose
  };
  result.NoseLight = {
    point: nose
  };
  result.Mouth = {
    point: (x, y) => {
      return muzzle(x, 17 + (y - 17) * p.ParamMouthOpenY);
    },
    alpha: Math.min(1, p.ParamMouthOpenY * 5)
  };
  result.Smile = {
    columns: 5,
    point: (x, y) => {
      return muzzle(x, y - Math.abs(x) * .32 * p.ParamSmile);
    }
  };
  result.Teeth = {
    point: joint(muzzle, 0, 4, 0, .86),
    alpha: (rabbit || hamster ? .92 : .32 * p.ParamMouthOpenY) * (1 - rest) * (1 - .7 * feed)
  };
  const leaf = pet.motion.feed === "guinea-pig";

  const treat = joint(muzzle, 0, (leaf ? 24.4 : 21) + 1.4 * chew + (p.ParamLowerFood ?? 0), p.ParamFoodTilt);

  result.Treat = {
    columns: 3,
    rows: 5,
    point(x, y) {
      const pull = leaf ? (p.ParamJaw ?? 0) * y / 28 : 0;

      return treat(x + pull, y * (1 - (pet.motion.feed === "rabbit" ? .15 : .06) * chew));
    },
    alpha: feed
  };

  return feed ? joint(treat, 0, -21) : muzzle;
}
