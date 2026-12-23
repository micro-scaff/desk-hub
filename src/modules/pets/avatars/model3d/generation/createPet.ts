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
  const root = new Part();

  const torso = root.joint(0, 1.06, 0);

  const head = root.joint(0, 2.48, 0.23);

  const {
    eyes, ears, highlights
  } = buildHead(head, model, cat);

  const tail = torso.joint(-0.54, -0.45, -0.34);

  const arms: Part[] = [];

  const legs: Part[] = [];

  const bowl = buildBowl(root);

  torso.oval(model.base, [
    0,
    0,
    0
  ], [
    0.98,
    1,
    0.9
  ], 36);
  torso.oval(model.chest, [
    0,
    -0.04,
    0.48
  ], [
    0.68,
    0.79,
    0.51
  ], 32);
  const radius = model.fluffy ? 0.225 : 0.164;

  tail.curve(model.base, radius, [
    [
      0,
      0,
      0
    ],
    [
      -0.7,
      -0.26,
      -0.37
    ],
    [
      -1.1,
      0.32,
      -0.38
    ],
    [
      -0.95,
      0.86,
      -0.36
    ]
  ]);
  tail.oval(model.chest, [
    -0.95,
    0.86,
    -0.36
  ], [
    radius,
    radius * 1.15,
    radius
  ]);

  if (!cat) {
    tail.scale.y = 0.67;
  }

  for (const side of [
    -1,
    1
  ]) {
    const arm = root.joint(0.52 * side, 1.24, 0.56);

    const leg = root.joint(side * 0.64, 0.76, -0.21);

    arms.push(arm);
    legs.push(leg);
    arm.oval(model.base, [
      0,
      -0.46,
      0.13
    ], [
      0.254,
      0.6,
      0.262
    ]);
    arm.oval(model.paws, [
      0,
      -0.97,
      0.23
    ], [
      0.282,
      0.224,
      0.29
    ]);
    leg.oval(model.base, [
      side * 0.054,
      -0.16,
      0
    ], [
      0.46,
      0.55,
      0.53
    ]);
    leg.oval(model.paws, [
      side * 0.12,
      -0.496,
      0.16
    ], [
      0.347,
      0.255,
      0.39
    ]);
  }

  return {
    root,
    pose: (input, motion, angle) => {
      const {
        run, rest, pet, nod, breathe, hop, stride, open, wag, ear, stretch
      } = motion;

      const sign = input.facing === "left" ? -1 : 1;

      const direction = input.scene === "desktop" ? 0.36 : (input.preview ? angle * Math.PI / 180 : 0);

      root.scale.x = sign;
      root.rotation.y = sign * (direction + run * 0.73);
      root.position.y = hop * 0.25 + Math.abs(stride) * 0.067;
      head.rotation.set(0.52 * nod - 0.04 * breathe, -0.14 * run, 0.17 * pet);
      head.scale.setScalar(1 - input.stage * 0.046);
      head.position.y = 2.44 - 0.9 * rest - 0.65 * stretch - 0.88 * nod + 0.038 * breathe;
      head.position.z = 0.23 + 0.47 * rest + 0.64 * stretch + 0.38 * nod;
      torso.scale.y = 1 - 0.27 * rest + 0.02 * breathe;
      torso.position.y = 1.06 - 0.29 * rest;
      torso.rotation.x = 0.42 * stretch;
      tail.rotation.z = wag * 0.2;
      tail.rotation.y = wag * 0.2;
      bowl.visible = nod > 0.25;

      for (const [
        i,
        arm
      ] of arms.entries()) {
        const side = i * 2 - 1;

        arm.rotation.x = -0.62 * side * stride - 1.15 * stretch - 0.93 * rest;
        arm.position.y = 1.24 - 0.37 * rest - 0.47 * stretch;
        legs[i].rotation.x = 0.69 * side * stride;
        ears[i].rotation.z = side * (cat ? -0.48 : 0.18) + ear;
        highlights[i].visible = open > 0.25;
        eyes[i].scale.y = Math.max(0.16, open);
      }
    }
  };
}
