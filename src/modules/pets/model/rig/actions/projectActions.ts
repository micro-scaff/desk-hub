/** 让补绘与常规姿态共用正式图集和骨架时钟，任何一帧只保留一个主体。 */
import type IModel from "../types/IModel";
import type IActionSurface from "../types/IActionSurface";
import type ISurface from "../types/ISurface";
import type IPart from "../types/IPart";
import type projectSkin from "../mesh/projectSkin";
import rollFrame from "../roll/rollFrame";
import actionMesh from "./actionMesh";
import contactProp from "../joints/contactProp";
import neutral from "../joints/neutral";

const names = [
  "",
  "Walk",
  "Run",
  "Roll",
  "Sleep"
];

/**
 * 在网格初始化时固定动作网格的密度，在切换时隐藏其余姿势和道具。
 * @param layers 已检查过归属的图层。
 * @param stage 当前成长阶段。
 * @param model 物种动作驱动。
 * @param normal 原始分件的投影。
 * @returns 每帧可见的动作和阴影。
 */
export default function projectActions(layers: ISurface[], stage: number, model: IModel, normal: ReturnType<typeof projectSkin>): ReturnType<typeof projectSkin> {
  const {
    action
  } = model;

  if (!action) {
    return normal;
  }

  const views = layers.find(part => {
    return part.action === "Roll";
  })?.views;

  const frames = new Map<string, IActionSurface>();

  const fixed: Record<string, IPart> = {};

  for (const part of layers) {
    if (!part.action) {
      continue;
    }

    const {
      action: key, box, floor = []
    } = part;

    if (!names.includes(key) || part.id !== `Base_Action${key}` || floor.length !== 40 || !floor.some(Boolean) || floor.some(y => {
      return !Number.isFinite(y) || y < 0 || y > 1;
    })) {
      throw new Error("动作原画标识或轮廓无效");
    }

    frames.set(part.id, {
      action: key,
      box,
      floor
    });
    const step = key === "Sleep" ? 5 : 3;

    fixed[part.id] = {
      columns: key === "Roll" ? 62 : Math.ceil(box[2] / step),
      rows: key === "Roll" ? 62 : Math.ceil(box[3] / step),
      point: (x, y) => {
        return [
          x,
          y
        ];
      },
      alpha: 0
    };
  }

  if (frames.size !== names.length - 1) {
    throw new Error("动作原画不全");
  }

  return input => {
    const state = normal(input);

    const key = names[input.ParamActionArt];

    let active = "";

    for (const [
      id,
      surface
    ] of frames) {
      if (surface.action === key) {
        if (surface.action === "Roll" && views && model.roll) {
          state[id] = {
            ...fixed[id],
            ...rollFrame(model.roll, views, stage, input)
          };
          active = id;

          continue;
        }

        const p = {
          ...neutral,
          ...input
        };

        const pose = action(p, stage, surface);

        state[id] = {
          ...fixed[id],
          point: actionMesh(surface, pose, input.ParamActionLoad ?? 0, input.ParamVolume ?? 0),
          alpha: 1
        };
        active = id;
      } else {
        state[id] = fixed[id];
      }
    }

    if (active) {
      for (const part of layers) {
        if (part.id === "Shadow") {
          const shadow = state[part.id];

          state[part.id].point = contactProp(part, shadow, [], input).point;

          continue;
        }

        if (part.action) {
          continue;
        }

        state[part.id].alpha = 0;
        state[part.id].depth = 0;
      }
    }

    return state;
  };
}
