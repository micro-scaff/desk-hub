import {
  Vector3
} from "three";

import type Part from "./Part";
import sculpt from "./sculpt";

interface ILimb {
  pivot: Part;
  shaft: Part;
  paw: Part;
  flexion: {value: number};
}

interface IBody {
  arms: ILimb[];
  legs: ILimb[];
  tailBase: Part;
  tail: Part;
}

function paw(leg: Part, x: number, y: number, z: number, size: number): Part {
  const ankle = leg.joint(x, y, z);

  ankle.name = `${leg.position.z > 0 ? "front" : "hind"}-${leg.position.x > 0 ? "right" : "left"}`;
  const foot = ankle.oval(leg.model.paws, 0, 0, 0, 0.282 * size, 0.222 * size, 0.317 * size, "paw", 44);

  sculpt(foot, point => {
    const groove = (Math.abs(point.x) - 0.285) * 10;

    const dip = Math.exp(-(groove ** 2)) * Math.max(0, point.z);

    point.y = point.y * (point.y < 0 ? 0.83 : 1) - 0.084 * dip;
    point.z -= 0.033 * dip;
  });

  return ankle;
}

/**
 * 构造胸腹、分趾脚掌及可弯曲的尾部。腿部关节与胸腹独立变化。
 * @param root 全身位移根节点。
 * @param torso 控制胸腹的局部节点。
 * @returns 步态与尾巴摆动关节。
 */
export default function buildBody(root: Part, torso: Part): IBody {
  const {
    model, cat
  } = root;

  const tailBase = torso.joint(-0.49, -0.41, -0.28);

  const tail = tailBase.joint(0, 0, 0);

  const arms: ILimb[] = [];

  const legs: ILimb[] = [];

  const body = torso.oval(model.base, 0, -0.016, 0, 0.907, 1.023, 0.847, "body", 98);

  sculpt(body, p => {
    p.x *= 1 - 0.208 * p.y;
    p.z *= 1 - 0.104 * p.y;

    if (model.fluffy && p.z > 0) {

      // 以胸腹曲面本身的高度差梳出几缕倾斜的毛，胸腹转向时仍保持连续。
      const curl = p.x - 0.06 * Math.sin(7.4 * p.y + 0.201);

      const falloff = Math.exp(-6.7 * p.x ** 2 - 8 * (p.y - 0.108) ** 2);

      const ends = 0.39 * Math.abs(curl) - 0.041 * Math.cos(27 * curl) - 0.163;

      const fringe = Math.min(1, Math.max(0, 12 * (p.y - ends)));

      p.z += (0.124 + 0.038 * Math.cos(27 * curl - 0.42 * p.y)) * fringe * falloff * p.z;
    }
  });

  tail.curve(model.base, model.fluffy ? (cat ? 0.221 : 0.262) : 0.171, [
    new Vector3(0, 0, 0),
    new Vector3(-0.57, -0.31, -0.27),
    new Vector3(cat ? -1.033 : -1.048, cat ? -0.26 : -0.181, -0.19),
    new Vector3(cat ? -1.22 : -1.25, 0.078, -0.07),
    new Vector3(cat ? -1.1 : -1.227, 0.498, -0.04),
    new Vector3(cat ? -1.181 : -0.932, cat ? 0.918 : 0.81, -0.03)
  ], "tail");

  if (!cat) {
    tail.scale.y = 0.887;
  }

  for (const side of [
    -1,
    1
  ]) {
    const arm = root.joint(0.467 * side, 1.27, 0.635);

    const leg = root.joint(side * 0.654, 0.789, -0.24);

    const fore = arm.joint(0, 0, 0);

    const hind = leg.joint(0, 0, 0);

    const sleeve = fore.oval(model.base, 0, -0.53, 0.151, 0.304, 0.646, 0.31, "limb", 44);

    sculpt(sleeve, p => {
      p.x = p.x * (1 - 0.15 * p.y) + side * (0.251 * p.y + 0.229 * Math.cos(p.y * 3.32));
      p.z -= 0.92 * p.y + 0.391 * p.y ** 2;
    });
    arms.push({
      pivot: arm,
      shaft: fore,
      flexion: sleeve.material.uniforms.flexion,
      paw: paw(arm, -0.124 * side, -1.039, 0.326, 1.03)
    });
    const haunch = hind.oval(model.base, side * 0.045, -0.181, 0, 0.449, 0.585, 0.51, "coat", 36);

    sculpt(haunch, p => {
      p.x -= 0.289 * side * p.y;
      p.z -= 0.34 * p.y;
    });
    legs.push({
      pivot: leg,
      shaft: hind,
      flexion: haunch.material.uniforms.flexion,
      paw: paw(leg, 0.147 * side, -0.536, 0.296, 1.115)
    });
  }

  return {
    arms,
    legs,
    tailBase,
    tail
  };
}
