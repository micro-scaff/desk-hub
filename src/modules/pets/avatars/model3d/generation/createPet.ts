import applyStride from "./applyStride";
import buildBody from "./buildBody";
import buildBowl from "./buildBowl";
import type IAvatarProps from "../../contracts/IAvatarProps";
import type poseFrame from "../../../utils/poseFrame";
import type preset from "../config/preset";
import buildHead from "./buildHead";
import Part from "./Part";

interface IRig {
  root: Part;
  pose: (input: IAvatarProps, motion: ReturnType<typeof poseFrame>, angle: number) => void;
}

/**
 * 组合三维角色关节，每次调用创建独立的几何、材质和动作状态。
 * @param model 当前型号参数。
 * @param cat 是否创建猫咪。
 * @returns 可更新姿态并独立释放的角色。
 */
export default function createPet(model: ReturnType<typeof preset>, cat: boolean): IRig {
  const root = new Part(model, cat);

  const torso = root.joint(0, 1.06, 0);

  const head = root.joint(0, 2.48, 0.23);

  const {
    eyes, ears, lids, tongue
  } = buildHead(head);

  const {
    tailBase, tail, arms, legs
  } = buildBody(root, torso);

  const bowl = buildBowl(root);

  return {
    root,
    pose: (input, motion, angle) => {
      const {
        run, rest, pet, nod, breathe, hop, stride, swing, open, wag, ear, stretch
      } = motion;

      const sign = input.facing === "left" ? -1 : 1;

      const direction = input.scene === "desktop" ? 0.36 * (1 - run) : (input.preview ? angle * Math.PI / 180 : 0);

      const bounce = run > 0 ? swing ** 2 / run : 0;

      const follow = 0.84 * stride - 0.54 * swing;

      root.scale.x = sign;
      root.rotation.y = sign * (direction + run * 1.39);
      root.position.y = hop * 0.165;
      head.rotation.set(0.48 * nod - 0.04 * breathe + 0.048 * bounce, -0.31 * run, 0.15 * pet + (cat ? 0.054 : -0.103) * (1 - run) + 0.027 * stride);
      const crouch = stretch + nod * 0.59 + 0.59 * rest;

      head.scale.setScalar(1 - input.stage * 0.046 - (cat ? 0 : 0.088 * crouch) - (cat ? 0.081 : 0.174) * run);
      head.position.y = 2.45 - 1.02 * rest - 0.694 * stretch - 0.946 * nod + 0.038 * breathe - 0.582 * run + 0.062 * bounce;
      head.position.z = 0.18 + 0.414 * rest + 0.578 * stretch + 0.39 * nod + 0.64 * run;
      torso.scale.y = 1 - 0.28 * rest - 0.352 * run + 0.02 * breathe;
      torso.position.y = 1.06 - 0.29 * rest + 0.081 * run + 0.056 * bounce;
      torso.rotation.x = 0.42 * stretch - 0.041 * stride;
      torso.scale.z = 1 + 0.428 * run;
      torso.position.z = -0.105 * run;
      tailBase.scale.set(1, 1 + 0.568 * run, 1 - 0.294 * run);
      tail.scale.x = 1 - 0.175 * run;
      tailBase.position.x = -0.49 + 0.49 * run;
      tailBase.position.y = -0.41 + 0.57 * run;
      tailBase.position.z = -0.28 - 0.186 * run;
      tail.rotation.y = wag * 0.187 - 1.51 * run + 0.23 * follow;
      tail.rotation.z = wag * 0.18 * (1 - run) - (cat ? 0.406 : 0.55) * run + 0.078 * follow;
      tongue.visible = rest + nod < 0.45;
      bowl.visible = nod > 0.25;

      for (const [
        i,
        arm
      ] of arms.entries()) {
        const side = i * 2 - 1;

        applyStride(arm, side, true, motion, bounce);
        applyStride(legs[i], side, false, motion, bounce);
        ears[i].rotation.z = side * (cat ? -0.275 : 0.063) + ear * (cat ? 1 : 0.47);
        eyes[i].visible = open > 0.28;
        lids[i].visible = !eyes[i].visible;
        eyes[i].scale.y = Math.max(0.16, open);
      }
    }
  };
}
