import type IAvatarProps from "@/shared/avatar/IAvatarProps";

interface ICrop {
  x: number;
  y: number;
  width: number;
}

/**
 * 待机姿势下头像的取景中心和边长，单位为模型坐标。
 */
const portrait: Record<IAvatarProps["kind"], ICrop> = {
  cat: {
    x: 133,
    y: 98,
    width: 196
  },
  dog: {
    x: 133,
    y: 111,
    width: 210
  },
  rabbit: {
    x: 132,
    y: 101,
    width: 192
  },
  hamster: {
    x: 128,
    y: 130,
    width: 196
  },
  "guinea-pig": {
    x: 128,
    y: 137,
    width: 184
  },
  chinchilla: {
    x: 143,
    y: 118,
    width: 198
  },
  parrot: {
    x: 132,
    y: 101,
    width: 180
  },
  turtle: {
    x: 162,
    y: 138,
    width: 172
  }
};

export default portrait;
