/** 松子用尾巴带起髋关节，前爪贴胸，落地后蓬尾继续向前。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.82, 2.01, 2.24),
  angles: [
    Array.of(0, 52, 142, 206, 247, 342)
  ],
  flex: Array.of(7, 8, 4, 15, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.1, 4, -8, 0.089, -0.61),
    Array.of(0.22, 55, -13, -0.015, 0.5),
    Array.of(0.35, 141, -11, -0.042, 0.88),
    Array.of(0.51, 199, 1, 0.054, -0.52),
    Array.of(0.66, 261, 7, -0.018, 0.74),
    Array.of(0.79, 343, 13, -0.028, 0.4),
    Array.of(0.87, 359, 5, 0.086, -0.22),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
