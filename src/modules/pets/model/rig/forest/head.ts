/** 同类身体结构的局部关节和贴图投影，接受独立物种的骨架参数。 */
import type TPetDefinition from "../../../species/TPetDefinition";
import type IPart from "../types/IPart";
import joint from "../joints/joint";
import eyes from "../joints/eyes";

/**
 * 分别驱动耳廓、侧脸、眼罩、吻部和胡须。食物由吻部带动。
 * @param pet 物种定义。
 * @param out 当帧部件。
 * @param p 动作与外观。
 * @param root 运动原点。
 * @returns 可供前掌定位的吻部坐标系。
 */
export default function head(pet: TPetDefinition<"ferret" | "fox" | "red-panda">, out: Record<string, IPart>, p: Record<string, number>, root: IPart["point"]): IPart["point"] {
  const fox = pet.anatomy === "fox";

  const ferret = pet.anatomy === "ferret";

  const {
    ParamRun: run, ParamRest: rest, ParamStretch: stretch, ParamPlay: play, ParamAngleX: turn
  } = p;

  const side = run + stretch;

  const sit = 1 - side - rest;

  const start = fox ? 115 : (ferret ? 116 : 112);

  const pivot = (ferret ? 135 : 138) * sit + run * (ferret ? 161 : 154) + stretch * (ferret ? 179 : 167) + rest * 149;

  const height = start * (sit + run) + stretch * 145 + rest * 174;

  const scale = p.ParamHeadScale * (1 - stretch * (1 - pet.shape.headScale) - .2 * rest - .078 * play);

  const skull = joint(root, pivot + p.ParamHeadX, height + p.ParamHeadY, p.ParamAngleZ, scale);

  const shape: IPart = {
    columns: 10,
    rows: 7,
    point(x, y) {
      return skull(x * (.97 + .03 * p.ParamFluff) + turn * 8 * (1 - (x / 89) ** 2), y);
    }
  };

  out.Base_Head = shape;
  out.Fleece = shape;
  out.Chest_Mask = shape;

  for (const name of [
    "Spots",
    "Patch",
    "Stripes"
  ]) {
    out[`Ink_${name}`] = {
      ...shape,
      alpha: p[`Param${name}`],
      point(x, y) {
        return shape.point(x + 5 * p.ParamSeed * (1 - (x / 74) ** 2), y + 2 * p.ParamSeed * Math.sin(x * .08));
      }
    };
  }

  const gap = ferret ? 32 : 35;

  const eyeSize = ferret ? .91 : (fox ? .92 : .99);

  const face = joint(skull, turn * 15 + 5 * side, p.ParamAngleY * 9 + 1, 0, 1 - .056 * Math.abs(turn));

  eyes(out, p, joint(face, 0, 0, 0, eyeSize), gap / eyeSize);

  if (!fox) {
    out.Ink_Band = {
      point: face
    };
  }

  for (const id of [
    "L",
    "R"
  ]) {
    const s = id === "L" ? -1 : 1;

    const far = Math.max(0, turn * s);

    const flick = p[`ParamEar${id}`] + .6 * p.ParamSpring;

    const angle = s * ((ferret ? 19 : 11) + 16 * flick + 17 * rest) - 14 * stretch - 9 * run;

    const rootX = fox ? 46 : (ferret ? 55 : 50);

    const size = (ferret ? 1 : .916 + .04 * run) - .15 * far - .12 * rest;

    const ear = joint(skull, s * rootX + 5 * turn, ferret ? -26 : -32, angle, size);

    const pinna: IPart = {
      rows: 6,
      point(x, y) {
        return ear(s * (x + 3.5 * flick * (y / 68) ** 2), y);
      }
    };

    out[`Base_Ear${id}`] = pinna;
    out[`EarLight${id}`] = pinna;
    const eye = joint(face, s * gap - 4 * s * far, 0, 0, eyeSize);

    out[`Brow${id}`] = {
      alpha: .83 * p[`ParamEye${id}Open`],
      point: (x, y) => {
        return eye(s * x, y);
      }
    };
    out[`Blush${id}`] = {
      alpha: .77 + .23 * p.ParamBlush,
      point: joint(face, s * (48 - 9 * far), 16 - 2 * p.ParamSmile)
    };
    out[`Whisker${id}`] = {
      alpha: (ferret ? .79 : .45) * (1 - .48 * rest),
      point: (x, y) => {
        return face(s * x * (1 - .26 * far - .1 * side), y + p.ParamBreath * x * .022);
      }
    };
  }

  const sniff = p.ParamSniff ?? 0;

  const bite = p.ParamMouthOpenY;

  const snout = joint(face, (fox ? 10 : 6) * turn, 1.6 * sniff + 1.5 * bite, 0, 1 - .11 * Math.abs(turn));

  out.Muzzle = {
    point: snout
  };
  const nose = joint(snout, 0, -sniff, 0, 1 + .05 * sniff);

  out.Nose_Button = {
    point: nose
  };
  out.NoseLight = {
    point: nose
  };
  const lip = fox ? 26 : 22;

  out.Smile = {
    columns: 5,
    point: (x, y) => {
      return snout(x, y - .3 * Math.abs(x) * p.ParamSmile);
    }
  };
  out.Mouth = {
    point: (x, y) => {
      return snout(x, lip + (y - lip) * bite);
    },
    alpha: Math.min(1, 6 * bite)
  };
  out.Treat = {
    point: pet.motion.feed === "fox" ? joint(undefined, 136, 200, 0, 1) : joint(snout, 0, lip + (pet.motion.feed === "ferret" ? 4 : 8) + 2 * bite + (p.ParamLower ?? 0), -6 + 7 * bite + (p.ParamTwist ?? 0)),
    alpha: p.ParamFeed
  };

  if (pet.motion.feed === "fox") {
    out.Tongue = {
      rows: 6,
      alpha: Math.min(1, 5 * p.ParamTongue),
      point: (x, y) => {
        return snout(x + .16 * y * Math.sin(.12 * y), lip + 4 + p.ParamTongue * y);
      }
    };
  }

  return snout;
}
