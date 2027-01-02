/** 麦芽从头到尾逐段弓背，腰椎先屈后伸，尾尖延迟扫过。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.84, 2.03, 2.17),
  angles: [
    Array.of(0, 64, 144, 204, 239, 338)
  ],
  flex: Array.of(10, 8, 6, 15, 7),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.11, 9, -7, 0.112, -0.94),
    Array.of(0.25, 78, -14, 0.065, 0.76),
    Array.of(0.36, 127, -7, -0.03, -0.3),
    Array.of(0.52, 189, 1, 0.06, 0.8),
    Array.of(0.65, 241, 5, 0.017, -0.42),
    Array.of(0.74, 319, 12, -0.08, 0.9),
    Array.of(0.89, 359, 6, 0.065, -0.29),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
