/** 豆豆把前爪收在颊囊下，小幅快速前滚，臀部落地后晃动一次。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.61, 1.76, 1.89),
  angles: [
    Array.of(0, 52, 137, 181, 228, 343)
  ],
  flex: Array.of(4, 4, 5, 0, 3),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.1, 6, -5, 0.07, -0.45),
    Array.of(0.23, 79, -16, 0.01, 0.7),
    Array.of(0.38, 149, -8, 0.04, -0.3),
    Array.of(0.51, 193, 1, 0.01, 0.5),
    Array.of(0.7, 276, 11, -0.04, 0.25),
    Array.of(0.83, 355, 15, 0.075, -0.2),
    Array.of(0.92, 360, 4, -0.035, 0.14),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
