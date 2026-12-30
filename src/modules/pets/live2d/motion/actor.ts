import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import schema from "@/shared/avatar/config";

import type readBundle from "../runtime/readBundle";
import PetModel from "../model/PetModel";
import palette from "../appearance/palette";
import stride from "./stride";

interface IActor {
  instance: PetModel;
  advance: (input: IAvatarProps, delta: number) => Float32Array;
  dispose: () => void;
}

function blendValues(values: Float32Array, before: Float32Array, weight: number): void {
  for (let i = 0; i < values.length; i++) {
    values[i] = before[i] + (values[i] - before[i]) * weight;
  }
}

/**
 * 每个角色独立管理动作起点、姿态过渡、物理跟随和换色缓存。
 * @param bundle 已校验的离线物种资源。
 * @returns 模型实例、按秒推进动作的方法和清理方法。
 */
export default function actor(bundle: ReturnType<typeof readBundle>): IActor {
  const instance = new PetModel(bundle);

  const model = instance.getModel();

  const core = model.getModel();

  const {
    ids
  } = core.parameters;

  const slots = new Map<string, number>();

  for (const [
    i,
    id
  ] of ids.entries()) {
    slots.set(id, i);
  }

  const index = (id: string): number => {
    const slot = slots.get(id);

    if (slot === undefined) {
      throw new Error(`宠物模型缺少参数 ${id}`);
    }

    return slot;
  };

  const apply = (parameters: Record<string, number>): void => {
    for (const [
      id,
      value
    ] of Object.entries(parameters)) {
      model.setParameterValueByIndex(index(id), value);
    }
  };

  let appearance: ReturnType<typeof palette>;

  let last: IAvatarProps | undefined;

  let time = 0;

  let blend = 1;

  const before = new Float32Array(ids.length);

  const neutral = new Float32Array(ids.length);

  let touch = 0;

  return {
    instance,
    dispose: () => {
      instance.release();
    },
    advance: (input, delta) => {
      if (!instance.isInitialized()) {
        throw new Error("宠物模型已释放");
      }

      const still = input.paused || input.reduced;

      const {
        pose, parameters, gait, stage
      } = input;

      // 指针悬停时路线暂停，宿主暂发 idle。保留迈步姿势，移开后接着走。
      if (input.kind === "cat" && input.paused && !input.reduced && gait && last?.pose === "run" &&
        gait === last.gait && stage === last.stage && parameters === last.parameters && (pose === "idle" || pose === "run")) {
        return appearance.colors;
      }

      if (!last || last.parameters !== parameters) {
        if (!schema.valid(parameters)) {
          throw new Error("宠物外观无效");
        }

        appearance = palette(input.kind, parameters, core.drawables.ids);
      }

      // Core 扩容时会重新绑定参数视图，跨帧只保存快照。
      const {
        values
      } = core.parameters;

      if (!last || pose !== last.pose || still) {
        time = 0;
        before.set(values);
        blend = last && !still ? 0 : 1;
      } else {
        time += delta;
      }

      const phase = pose === "run" && !still ? gait?.phase() : undefined;

      instance.sample(pose, time, phase);

      if (gait && phase !== undefined) {
        apply(stride(input.kind, phase, gait.period));
      }

      const pressed = Number(input.petting || pose === "pet");

      touch += (pressed - touch) * (still || !last ? 1 : Math.min(1, delta * 12));

      if (touch > 0.001) {
        neutral.set(values);
        instance.applyExpression(still ? 0 : delta);
        blendValues(values, neutral, touch);

        if (pose !== "pet") {
          model.addParameterValueByIndex(index("ParamAngleZ"), 6 * Math.sin(time * 5.6) * touch);
        }
      }

      model.addParameterValueByIndex(index("ParamHeadScale"), -0.035 * stage);
      const speed = pose === "run" ? (input.kind === "cat" ? 6 : 9) : 4.5;

      blend = Math.min(1, blend + delta * speed);

      if (blend < 1) {
        blendValues(values, before, blend * blend * (3 - 2 * blend));

        // 坐姿转侧身时，远侧后爪先收进腹下再落地。
        const run = values[index("ParamRun")];

        if (input.kind === "cat" && run > 0 && run < 1) {
          model.addParameterValueByIndex(index("ParamLiftHR"), 23 * Math.sin(Math.PI * run));
        }
      }

      apply(appearance.parameters);
      model.setParameterValueByIndex(index("ParamGrow"), stage / 2);
      instance.update(still ? 0 : delta);
      last = input;

      return appearance.colors;
    }
  };
}
