/** 冰糖压低腹部，用鳍肢引导肩部翻转，脚蹼在后半程帮助坐起。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.26, 2.4, 2.59),
  angles: [
    Array.of(0, 59, 144, 204, 236, 342),
    Array.of(0, 66, 136, 204, 232, 346),
    Array.of(0, 72, 138, 195, 236, 343)
  ],
  flex: Array.of(6, 7, 9, 2, 3),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.16, 5, -6, 0.066, -0.82),
    Array.of(0.25, 54, -10, 0.045, 0.48),
    Array.of(0.39, 145, -5, -0.01, 0.95),
    Array.of(0.51, 190, 1, 0.052, -0.7),
    Array.of(0.63, 220, 5, 0.025, 0.39),
    Array.of(0.71, 258, 7, 0.011, 0.91),
    Array.of(0.84, 344, 10, 0.018, 0.33),
    Array.of(0.93, 360, 3, 0.047, -0.31),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
