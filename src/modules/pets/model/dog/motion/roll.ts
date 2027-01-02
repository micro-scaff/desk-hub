/** 布丁先低头压肩，后腿蹬出，垂耳和尾尖滞后，落地时前掌回弹。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.15, 2.36, 2.63),
  angles: [
    Array.of(0, 58, 159, 211, 248, 341),
    Array.of(0, 57, 154, 202, 251, 346),
    Array.of(0, 53, 153, 205, 244, 342)
  ],
  flex: Array.of(7, 5, 9, 11, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.12, 3, -8, 0.09, -0.5),
    Array.of(0.24, 40, -14, 0.05, 0.88),
    Array.of(0.34, 118, -11, -0.03, 0.64),
    Array.of(0.49, 183, 0, 0.05, -0.77),
    Array.of(0.63, 223, 4, 0.012, 0.81),
    Array.of(0.76, 310, 12, -0.07, 1),
    Array.of(0.85, 355, 9, 0.08, -0.35),
    Array.of(0.93, 360, 3, -0.02, 0.22),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
