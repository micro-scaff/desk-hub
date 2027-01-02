/** 柚子降低肩膀，以背部宽面缓慢过顶，四肢贴身再撑地。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.47, 2.68, 2.98),
  angles: [
    Array.of(0, 62, 146, 200, 239, 342)
  ],
  flex: Array.of(4, 5, 5, 0, 3),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.18, 8, -9, 0.066, -0.7),
    Array.of(0.31, 77, -14, 0.046, 0.7),
    Array.of(0.44, 149, -6, 0.038, -0.44),
    Array.of(0.55, 190, 1, 0.061, 0.26),
    Array.of(0.66, 217, 6, 0.013, 0.84),
    Array.of(0.8, 312, 11, -0.015, 0.38),
    Array.of(0.93, 359, 5, 0.055, -0.25),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
