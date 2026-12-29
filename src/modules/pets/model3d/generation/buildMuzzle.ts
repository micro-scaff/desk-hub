import {
  Vector3
} from "three";

import type poseFrame from "../../utils/poseFrame";
import type Part from "./Part";
import sculpt from "./sculpt";

/**
 * 口鼻共用一片起伏的曲面，沿其弧度安放微笑和胡须根。
 * @param head 角色的头部关节。
 * @returns 同步张嘴幅度与舌尖伸缩的姿态更新函数。
 */
export default function buildMuzzle(head: Part): (motion: ReturnType<typeof poseFrame>) => void {
  const {
    model, cat
  } = head;

  const muzzle = head.oval(model.chest, 0, -0.304, 1.037, cat ? 0.398 : 0.441, cat ? 0.218 : 0.245, 0.215, "muzzle", 56);

  sculpt(muzzle, p => {
    p.y += 0.09 * Math.cos(p.x * 4.4);
    p.z -= 0.06 * Math.exp(-11 * p.x ** 2);
  });

  const jaw = head.joint(0, -0.33, 1.229);

  jaw.oval("#552624", 0, -0.105, 0, cat ? 0.15 : 0.171, 0.113, 0.046, "line");
  const tongue = head.joint(0, -0.388, 1.243);

  tongue.name = "tongue";
  sculpt(tongue.oval("#ff7d86", 0, -0.121, 0, cat ? 0.105 : 0.118, 0.121, 0.049, "nose"), p => {
    p.x *= 1 - 0.16 * p.y;
    p.z -= 0.065 * Math.exp(-26 * p.x ** 2) * (1 - p.y ** 2);
  });
  tongue.curve("#c9435c", 0.009, [
    new Vector3(0, -0.031, 0.032),
    new Vector3(0, -0.106, 0.046),
    new Vector3(0, -0.189, 0.039)
  ]);

  for (const side of [
    -1,
    1
  ]) {
    const width = side * (cat ? 0.148 : 0.218);

    head.curve("#542a29", 0.019, [
      new Vector3(0, -0.269, 1.247),
      new Vector3(0, -0.331, 1.243),
      new Vector3(width * 0.52, cat ? -0.396 : -0.402, cat ? 1.234 : 1.292),
      new Vector3(width * 0.873, cat ? -0.368 : -0.366, cat ? 1.227 : 1.244),
      new Vector3(width, cat ? -0.328 : -0.308, 1.225)
    ]);

    if (cat) {
      head.oval("#b97650", 0.24 * side, -0.282, 1.208, 0.014, 0.014, 0.013, "line", 12);
      head.oval("#b97650", 0.195 * side, -0.309, 1.22, 0.012, 0.012, 0.012, "line", 12);
    }
  }

  const nose = head.oval(model.nose, 0, -0.219, 1.247, cat ? 0.116 : 0.161, cat ? 0.082 : 0.116, cat ? 0.079 : 0.094, "nose", 44);

  sculpt(nose, vertex => {
    vertex.x *= 1 + vertex.y * 0.38;
    vertex.y -= 0.07 * Math.cos(vertex.x * 3.8);
  });

  return ({
    feed, lick, rest, pet, nuzzle
  }) => {

    // 狗狗平时吐舌，进食时与猫咪一样先张嘴，再从唇下向前探舌。
    const pant = cat ? 0 : Math.max(0, 1 - feed - rest);

    const smile = pet * Math.max(0, 1 - feed - rest);

    const opening = pant + 0.14 * feed + 1.18 * lick + (cat ? 0.85 : 0.18) * smile;

    const length = pant + 1.98 * lick + (cat ? 0.47 : 0.12) * smile;

    jaw.visible = opening > 0.06;
    jaw.scale.set(1 + 0.14 * pet + 0.1 * lick, opening, 1);
    tongue.visible = length > 0.06;
    tongue.position.y = -0.33 - 0.058 * Math.min(1, opening);
    tongue.scale.set(1 + 0.28 * lick, length, 1);
    tongue.rotation.set(-0.16 - 0.13 * lick, 0, 0.12 * nuzzle);
  };
}
