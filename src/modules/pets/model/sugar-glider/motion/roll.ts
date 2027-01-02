/** 星星收拢飞膜，尾巴贴背，过顶后前掌先展开。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.96, 2.14, 2.33),
  angles: [
    Array.of(0, 58, 147, 203, 259, 341)
  ],
  flex: Array.of(6, 5, 10, 11, 3),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.14, 11, -6, 0.07, -0.93),
    Array.of(0.24, 60, -11, 0.038, 0.55),
    Array.of(0.39, 148, -8, -0.018, 0.62),
    Array.of(0.49, 179, -2, 0.049, -0.43),
    Array.of(0.58, 209, 4, 0.063, 0.3),
    Array.of(0.73, 298, 10, -0.092, 0.89),
    Array.of(0.86, 353, 11, 0.072, 0.5),
    Array.of(0.96, 360, 1, 0.015, -0.2),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
