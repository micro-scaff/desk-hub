/** 枫叶低伏收起前掌，尾巴随身体翻转，后足发力回到伏姿。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.96, 2.19, 2.4),
  angles: [
    Array.of(0, 65, 141, 199, 248, 340)
  ],
  flex: Array.of(7, 8, 7, 14, 5),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.15, 3, -8, 0.075, -0.75),
    Array.of(0.26, 55, -14, 0.01, 0.97),
    Array.of(0.4, 154, -7, -0.033, 0.21),
    Array.of(0.53, 199, 2, 0.041, -0.75),
    Array.of(0.64, 239, 4, 0.039, 0.91),
    Array.of(0.78, 325, 13, -0.054, 0.34),
    Array.of(0.89, 357, 6, 0.077, -0.4),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
