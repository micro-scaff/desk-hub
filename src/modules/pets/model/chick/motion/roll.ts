/** 米粒轻啄地面后蹬腿，绒羽随双翼轻拍，脚趾在落地前伸开。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.81, 1.94, 2.15),
  angles: [
    Array.of(0, 55, 131, 201, 256, 343)
  ],
  flex: Array.of(7, 6, 10, 3, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.13, 5, -5, 0.08, -0.53),
    Array.of(0.22, 56, -8, -0.045, 0.69),
    Array.of(0.34, 125, -7, -0.04, 0.87),
    Array.of(0.48, 185, 1, 0.063, -0.31),
    Array.of(0.57, 214, 3, 0.01, 0.7),
    Array.of(0.7, 273, 7, -0.051, -0.32),
    Array.of(0.84, 346, 10, 0.017, 0.91),
    Array.of(0.93, 360, 3, 0.051, -0.2),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
