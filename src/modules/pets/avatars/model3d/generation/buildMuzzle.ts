import {
  Vector3
} from "three";

import type Part from "./Part";
import sculpt from "./sculpt";

/**
 * 口鼻共用一片起伏的曲面，沿其弧度安放微笑和胡须根。
 * @param head 角色的头部关节。
 * @returns 可在睡觉和进食时收回的舌头关节。
 */
export default function buildMuzzle(head: Part): Part {
  const {
    model, cat
  } = head;

  const muzzle = head.oval(model.chest, 0, -0.304, 1.037, cat ? 0.398 : 0.441, cat ? 0.218 : 0.245, 0.215, "muzzle", 56);

  sculpt(muzzle, p => {
    p.y += 0.09 * Math.cos(p.x * 4.4);
    p.z -= 0.06 * Math.exp(-11 * p.x ** 2);
  });

  const tongue = head.joint(0, 0, 0);

  if (!cat) {
    tongue.oval("#552624", 0, -0.435, 1.229, 0.171, 0.113, 0.046, "line");
    tongue.oval("#ff7d86", 0, -0.509, 1.261, 0.118, 0.121, 0.049).rotation.x = -0.16;
    tongue.curve("#d74d60", 0.007, [
      new Vector3(0, -0.434, 1.303),
      new Vector3(0, -0.518, 1.31),
      new Vector3(0, -0.581, 1.308)
    ]);
  }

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

  return tongue;
}
