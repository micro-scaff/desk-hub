/** 芋圆先把下巴藏入胸口，以厚实的肩背过渡，短足收紧再探出。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.21, 2.41, 2.65),
  angles: [
    Array.of(0, 64, 140, 202, 247, 341)
  ],
  flex: Array.of(5, 4, 6, 0, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.15, 7, -9, 0.074, -0.6),
    Array.of(0.28, 66, -14, 0.03, 0.8),
    Array.of(0.39, 138, -8, 0.044, -0.6),
    Array.of(0.53, 188, 0, 0.055, 0.32),
    Array.of(0.65, 229, 7, 0.008, 0.8),
    Array.of(0.81, 333, 12, -0.038, 0.63),
    Array.of(0.9, 359, 7, 0.04, -0.22),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
