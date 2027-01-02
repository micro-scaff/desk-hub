/** 青团先盘紧再沿脊柱滚过腹鳞，头颈和尾端依次伸展。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.49, 2.69, 2.82),
  angles: [
    Array.of(0, 63, 158, 196, 242, 341),
    Array.of(0, 56, 149, 183, 237, 337),
    Array.of(0, 49, 146, 190, 234, 338)
  ],
  flex: Array.of(9, 0, 0, 12, 7),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.13, 7, -7, 0.08, -0.63),
    Array.of(0.28, 69, -12, 0.051, 0.6),
    Array.of(0.39, 137, -6, -0.036, 0.92),
    Array.of(0.53, 189, 0, 0.047, -0.48),
    Array.of(0.64, 238, 7, 0.013, -0.68),
    Array.of(0.78, 308, 11, -0.032, 0.85),
    Array.of(0.89, 353, 7, 0.048, 0.33),
    Array.of(0.97, 360, 1, 0.019, -0.17),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
