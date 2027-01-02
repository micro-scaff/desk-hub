/** 蛋黄用蹼足推地，弯颈、抬尾，背部承重时交替划脚。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.13, 2.39, 2.58),
  angles: [
    Array.of(0, 68, 143, 209, 271, 342),
    Array.of(0, 72, 128, 203, 268, 337),
    Array.of(0, 73, 134, 205, 275, 341)
  ],
  flex: Array.of(8, 10, 6, 4, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.15, 9, -9, 0.061, -0.5),
    Array.of(0.29, 83, -11, 0.017, 0.83),
    Array.of(0.42, 154, -4, 0.024, -0.71),
    Array.of(0.51, 188, 2, 0.071, 0.81),
    Array.of(0.6, 213, 4, 0.028, -0.67),
    Array.of(0.72, 270, 9, -0.03, 0.89),
    Array.of(0.82, 337, 12, -0.027, 0.1),
    Array.of(0.91, 359, 5, 0.061, -0.51),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
