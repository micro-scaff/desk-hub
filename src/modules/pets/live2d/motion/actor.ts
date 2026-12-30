import type IAvatarProps from "@/shared/avatar/IAvatarProps";
import poseFrame from "@/shared/avatar/poseFrame";
import schema from "@/shared/avatar/config";
import {
  AnimationValues,
  ModelInstance,
  PhysicsRig,
  evaluateCurve
} from "mochi2d";

import type readBundle from "../runtime/readBundle";
import palette from "../appearance/palette";
import stride from "./stride";

interface IActor {
  instance: ModelInstance;
  advance: (input: IAvatarProps, delta: number) => Float32Array;
}

/**
 * 每个角色独立管理动作起点、姿态过渡、物理跟随和换色缓存。
 * @param bundle 已解析的物种资源。
 * @returns 模型实例和以秒为单位的推进函数。
 */
export default function actor(bundle: ReturnType<typeof readBundle>): IActor {
  const {
    model, motions, happy
  } = bundle;

  const instance = new ModelInstance(model);

  const values = new AnimationValues(model);

  const rig = new PhysicsRig(bundle.physics, values);

  let appearance: ReturnType<typeof palette>;

  let last: IAvatarProps | undefined;

  let time = 0;

  let blend = 1;

  const before = new Float32Array(instance.parameterValues);

  let touch = 0;

  return {
    instance,
    advance: (input, delta) => {
      const still = input.paused || input.reduced;

      const {
        pose, parameters, gait, stage
      } = input;

      if (!last || last.parameters !== parameters) {
        if (!schema.valid(parameters)) {
          throw new Error("宠物外观无效");
        }

        appearance = palette(input.kind, parameters, model.meshes.ids);
      }

      if (!last || pose !== last.pose || still) {
        time = 0;
        before.set(instance.parameterValues);
        blend = last && !still ? 0 : 1;
      } else {
        time += delta;
      }

      const motion = motions[pose];

      const phase = pose === "run" && !still ? gait?.phase() : undefined;

      const local = pose === "run" && phase !== undefined && !still ? (phase / (2 * Math.PI)) * motion.duration : time;

      values.restore();

      for (const curve of motion.curves) {
        values.set(curve.id, evaluateCurve(curve, local % motion.duration, motion.restricted));
      }

      if (pose === "run" && gait && !still) {
        const walk = stride(poseFrame("run", time, undefined, 1, phase, false, gait.period));

        for (const [
          id,
          value
        ] of Object.entries(walk)) {
          values.set(id, value);
        }
      }

      const pressed = Number(input.petting || pose === "pet");

      touch += (pressed - touch) * (still || !last ? 1 : Math.min(1, delta * 12));

      if (touch > 0.001) {
        for (const param of happy.parameters) {
          values.add(param.id, param.value, touch);
        }

        if (pose !== "pet") {
          values.add("ParamAngleZ", 6 * Math.sin(time * 5.6) * touch);
        }
      }

      values.add("ParamHeadScale", -0.035 * stage);
      blend = Math.min(1, blend + delta * (pose === "run" ? 9 : 4.5));

      if (blend < 1) {
        const weight = blend * blend * (3 - 2 * blend);

        for (const [
          i,
          element
        ] of before.entries()) {
          values.values[i] = element + (values.values[i] - element) * weight;
        }
      }

      for (const [
        id,
        value
      ] of Object.entries(appearance.parameters)) {
        values.set(id, value);
      }

      values.set("ParamGrow", stage / 2);

      if (!still) {
        rig.frame(delta);
      }

      instance.parameterValues.set(values.values);
      instance.evaluate();
      last = input;

      return appearance.colors;
    }
  };
}
