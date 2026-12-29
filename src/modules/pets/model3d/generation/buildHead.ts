import {
  Vector3
} from "three";

import type poseFrame from "../../utils/poseFrame";
import type Part from "./Part";
import sculpt from "./sculpt";
import buildMuzzle from "./buildMuzzle";

type TAnimate = (motion: ReturnType<typeof poseFrame>) => void;

function earShape(ear: Part, side: number): void {
  const {
    model, cat
  } = ear;

  if (cat) {
    sculpt(ear.oval(model.base, 0, 0.2, 0, 0.46, 0.648, 0.342, "ear", 56), point => {
      const {
        x, y, z
      } = point;

      point.x *= 1 - y * 0.61;

      if (z > 0) {
        point.z -= 0.63 * z ** 1.2 * Math.exp(-2.74 * (x ** 2 + y ** 2));
      }
    });

    if (model.fluffy) {
      for (const sign of [
        -1,
        1
      ]) {
        const down = ear.oval(model.chest, sign * 0.058, 0.092, 0.195, 0.091, 0.202, 0.052, "coat", 24);

        sculpt(down, p => {
          p.x = p.x * (1 - 0.72 * p.y) - side * 0.18 * p.y ** 2;
        });
        down.rotation.z = 0.32 * sign;
      }
    }

    return;
  }

  sculpt(ear.oval(model.ears, side * 0.27, -0.48, 0.378, 0.465, 0.86, 0.457, "ear", 84), point => {
    const {
      x, y, z
    } = point;

    point.x = x * (0.964 - 0.027 * y) + side * (0.18 * Math.cos(2.71 * y) - 0.28 * y);
    point.z += 0.216 * Math.sin(y * 3.8) + 0.14 * Math.cos(5.4 * x * side + y) * Math.max(z, 0) - 0.25 * y ** 2;

    if (model.fluffy && y < -0.21) {
      const wave = (Math.cos(8.21 * x * side + 2.26 * y) - 0.18) * (-0.21 - y) ** 1.42;

      point.z += 0.198 * wave * z;
      point.y -= 0.063 * wave;
      point.x += side * 0.038 * wave;
    }
  });
}

function tuft(head: Part, x: number, y: number, z: number, angle: number, size: number): void {
  const curl = head.oval(head.model.base, x, y, z, 0.153 * size, 0.203 * size, 0.206 * size, "coat", 36);

  sculpt(curl, point => {
    point.x = point.x * (1 - 0.43 * point.y) - 0.27 * point.y ** 2;
    point.z *= 1 - 0.46 * point.y;
  });
  curl.rotation.z = angle;
}

/**
 * 雕刻柔软头形、耳廓和眉眼，睁眼与闭眼使用各自的曲面。
 * @param head 控制头部的关节。
 * @returns 根据姿态同步更新口舌、眼睑、耳根和腮红的函数。
 */
export default function buildHead(head: Part): TAnimate {
  const {
    model, cat
  } = head;

  const face = head.oval(model.base, 0, 0, 0, cat ? 1.404 : 1.309, cat ? 1.086 : 1.154, 1.14, "face", 112);

  sculpt(face, point => {
    const {
      y
    } = point;

    const fluff = model.fluffy ? (cat ? 0.049 : 0.029) * Math.exp(-12 * (y + 0.31) ** 2) : 0;

    if (model.fluffy && cat) {
      const ridge = Math.exp(-((y + 0.28) ** 2) * 346) + 0.76 * Math.exp(-((y + 0.426) ** 2) * 395);

      point.x *= 1 + 0.067 * ridge * Math.abs(point.x) ** 9;
      point.y -= 0.046 * ridge * Math.abs(point.x) ** 10;
    }

    point.x *= 1 - (cat ? 0.118 : 0.045) * y + fluff + (cat ? 0 : 0.052 * y ** 2);
    point.z *= 1 - 0.05 * y;
    point.y *= cat ? 1.082 - 0.082 * y ** 2 : 1.067 - 0.067 * y ** 2;
  });

  if (model.fluffy) {
    tuft(head, 0.048, 1.05, 0.146, 1.34, 1.02);
    tuft(head, 0.225, 1.033, 0.171, 1.112, 0.92);
    tuft(head, -0.12, 1.014, 0.144, 1.39, 0.955);
  }

  const animate = [
    buildMuzzle(head)
  ];

  for (const side of [
    -1,
    1
  ]) {
    const ear = head.joint((cat ? 0.885 : 0.956) * side, cat ? 0.604 : 0.675, cat ? 0.048 : 0.13);

    earShape(ear, side);

    const eye = head.joint((cat ? 0.571 : 0.545) * side, cat ? -0.086 : -0.089, 1.049);

    eye.rotation.y = side * 0.3;
    eye.oval(model.eyes, 0, 0, 0, cat ? 0.221 : 0.238, cat ? 0.24 : 0.252, 0.126, "eye", 44);
    const lid = head.joint(eye.position.x, eye.position.y, eye.position.z);

    lid.rotation.y = eye.rotation.y;
    lid.curve("#492421", 0.025, [
      new Vector3(-0.178, 0.012, 0.009),
      new Vector3(0, -0.047, 0.03),
      new Vector3(0.178, 0.012, 0.009)
    ]);

    animate.push(({
      ear: twitch, open, pet, nuzzle, feed
    }) => {
      const relax = (cat ? -0.17 : 0.105) * pet;

      ear.rotation.z = side * ((cat ? -0.275 : 0.063) + relax) + twitch * (cat ? 1 : 0.47) + 0.086 * nuzzle;
      eye.visible = open > 0.28;
      eye.scale.y = Math.max(0.16, open);
      eye.position.y = lid.position.y - 0.06 * feed;
      lid.visible = !eye.visible;

      // 抚摸时眼尾向下，弧度随蹭头加深。睡眠和眨眼保持自然下垂。
      lid.scale.x = 1 + 0.22 * pet;
      lid.scale.y = pet > 0.5 ? -1.52 - 0.35 * Math.abs(nuzzle) : 1;
    });

    if (cat && model.pattern) {
      const brow = head.oval(model.base, side * 0.61, 0.262, 0.969, 0.108, 0.033, 0.034, "brow", 24);

      brow.rotation.y = side * 0.39;
      brow.rotation.z = -side * 0.23;
    }

    if (cat) {
      for (const sign of [
        -1,
        1
      ]) {
        head.curve("#864327", 0.014, [
          new Vector3(0.926 * side, -0.308 + 0.037 * sign, 0.85),
          new Vector3(1.221 * side, -0.247 + 0.093 * sign, 0.79),
          new Vector3(1.557 * side, -0.292 + 0.182 * sign, 0.7)
        ]);
      }
    }
  }

  return motion => {
    face.material.uniforms.affection.value = 0.85 * motion.pet + 0.15 * Math.abs(motion.nuzzle);

    for (const update of animate) {
      update(motion);
    }
  };
}
