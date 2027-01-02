/** 团子以环尾护背，前爪抱胸，仰卧时短暂停顿再蹬腿起来。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.31, 2.54, 2.77),
  angles: [
    Array.of(0, 70, 163, 197, 233, 340),
    Array.of(0, 66, 158, 201, 238, 344),
    Array.of(0, 64, 158, 201, 233, 344)
  ],
  flex: Array.of(6, 8, 8, 12, 5),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.15, 7, -9, 0.092, -0.81),
    Array.of(0.3, 90, -12, 0.025, 0.77),
    Array.of(0.4, 162, -6, 0.012, -0.41),
    Array.of(0.5, 193, 1, 0.079, 0.65),
    Array.of(0.61, 205, 4, 0.055, -0.5),
    Array.of(0.72, 264, 8, -0.019, 0.92),
    Array.of(0.83, 343, 12, -0.043, 0.62),
    Array.of(0.91, 359, 6, 0.082, -0.25),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
