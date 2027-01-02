/** 解释离线原画图集的关节绑定，核心装配只接收分龄几何和独立动作。 */
import type IPart from "../types/IPart";
import type ISkin from "../types/ISkin";
import type ISurface from "../types/ISurface";
import type IModel from "../types/IModel";
import neutral from "../joints/neutral";
import skeleton from "../joints/skeleton";
import expression from "../joints/expression";
import contactProp from "../joints/contactProp";

type TFrame = Record<string, number>;

/**
 * 验证每个部件都有实际的骨骼或道具控制器，再为当前角色创建绘制函数。
 * @param model 当前物种的姿态控制器。
 * @param atlas 来自该物种和年龄的图集。
 * @param stage 成长阶段。
 * @returns 输入物种的独立动作采样并输出可见表面。
 */
export default function projectSkin(model: IModel, atlas: unknown, stage: 0 | 1 | 2): (input: TFrame) => Record<string, IPart> {
  const {
    illustrate
  } = model;

  if (!illustrate) {
    return input => {
      return model.parts(input, stage);
    };
  }

  const data = atlas as {
    skin: ISkin;
    layers: ISurface[];
  };

  if (!data?.skin || !Array.isArray(data.layers)) {
    throw new Error("宠物图集不匹配");
  }

  const {
    skin, layers
  } = data;

  const controls = model.parts({}, stage);

  const bones = new Set([
    "body",
    "head",
    ...Object.keys(skin.bones)
  ]);

  const ids = new Set(layers.map(item => {
    return item.id;
  }));

  if (!ids.has("Base_Body") || !ids.has("Base_Head") || skin.eyes.length === 0 || !Number.isFinite(skin.scale) || skin.scale <= 0) {
    throw new Error("原画缺少躯干、头部或眼部绑定");
  }

  const coordinates = [
    skin.body,
    skin.head,
    skin.mouth,
    ...skin.eyes,
    ...Object.values(skin.bones)
  ];

  if (coordinates.some((point, index) => {
    return point.length < (index === 0 ? 2 : 4) || point.some(value => {
      return !Number.isFinite(value);
    });
  })) {
    throw new Error("原画关节坐标无效");
  }

  for (const name of bones) {
    if (layers.every(part => {
      return !(part.bone === name && part.id.startsWith("Base_"));
    })) {
      throw new Error(`原画缺少 ${name} 纹理`);
    }
  }

  for (const index of skin.eyes.keys()) {
    const side = index ? "R" : "L";

    if (!ids.has(`Eyes_Iris${side}`) || !ids.has(`Closed${side}`)) {
      throw new Error("原画缺少眼球或眼睑");
    }
  }

  for (const {
    id, bone, eye, lid
  } of layers) {
    const index = eye ?? lid;

    if ((bone ? !bones.has(bone) : !Object.hasOwn(controls, id)) || (index !== undefined && skin.eyes[index] === undefined)) {
      throw new Error(`原画缺少关节 ${id}`);
    }
  }

  return input => {
    const motion: TFrame = {
      ...neutral,
      ParamTongue: 0,
      ParamMouthOpenY: 0,
      ParamGrow: stage / 2,
      ...input
    };

    const props = model.parts(motion, stage);

    const pose = illustrate(motion, stage, skin.scale);

    pose.body[3] = (pose.body[3] ?? 1) + (motion.ParamVolume || 0) * .035;
    const joints = skeleton(skin, pose);

    const mouth = joints.head(skin.mouth[0], skin.mouth[1]);

    const result: Record<string, IPart> = {};

    const touch = Math.max(motion.ParamGroom ?? 0, Math.abs(motion.ParamScratch ?? 0));

    const lift = pose.front?.[0] ?? Number(touch > .05);

    const raised = [
      "",
      "FL",
      "FR",
      "HL",
      "HR"
    ][lift];

    for (const part of layers) {
      const {
        id, bone, pattern, box
      } = part;

      if (!bone) {
        result[id] = contactProp(part, props[id], mouth, motion, pose[id]);

        if (id === "Nose_Tongue" && skin.bones.Tongue) {
          result[id].alpha = 0;
        }

        continue;
      }

      if (part.jaw || part.eye !== undefined || part.lid !== undefined) {
        result[id] = expression(part, skin, joints.head, motion, pose.eyes);

        continue;
      }

      const point = joints[bone];

      let density = bone === "body" || bone === "head" ? 12 : 7;

      // 短腿随体型缩小时也要给足端保留足够的采样点，避免承重时脚掌滑动。
      if ((/^(?:Foot|[FH][LR])/u).test(bone)) {
        const limb = skin.bones[bone];

        density = Math.min(7, Math.max(3, Math.hypot(limb[2] - limb[0], limb[3] - limb[1]) / 6));
      }

      const alpha = part.dye ? motion[`dye_${part.dye}`] ?? 0 : 1;

      result[id] = {
        columns: Math.max(3, Math.ceil(box[2] / density)),
        rows: Math.max(3, Math.ceil(box[3] / density)),
        point,
        alpha: part.action ? 0 : alpha
      };

      if (bone === "Tongue") {
        result[id].alpha = Math.min(1, motion.ParamTongue * 4);

        result[id].point = (x, y) => {
          return point(skin.mouth[0] + (x - skin.mouth[0]) * motion.ParamTongue, y);
        };
      }

      if (raised === bone) {
        result[id].depth = 1;
      }

      if (pattern) {
        result[id].alpha = (motion[`Param${pattern}`] || 0) * (motion.ParamPatternLayer || 0);

        result[id].point = (x, y) => {
          return point(x + motion.ParamSeed * 2.7, y);
        };
      }
    }

    return result;
  };
}
