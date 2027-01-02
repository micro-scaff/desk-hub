/** 糯米先收耳蓄力，后足带髋越过肩部，最后长耳随抬头回正。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.91, 2.12, 2.28),
  angles: [
    Array.of(0, 67, 152, 219, 261, 343),
    Array.of(0, 68, 146, 202, 254, 346),
    Array.of(0, 62, 143, 201, 259, 348)
  ],
  flex: Array.of(10, 10, 5, 3, 6),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.14, 1, -6, 0.12, -1),
    Array.of(0.22, 31, -12, 0.09, 0.61),
    Array.of(0.31, 112, -13, -0.055, 1),
    Array.of(0.43, 170, -4, 0.04, -0.5),
    Array.of(0.55, 205, 2, 0.02, 0.68),
    Array.of(0.71, 296, 8, -0.05, -0.64),
    Array.of(0.8, 349, 13, -0.08, 0.6),
    Array.of(0.9, 360, 5, 0.045, -0.3),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
