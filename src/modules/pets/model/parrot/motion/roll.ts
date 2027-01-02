/** 青柠折翼低头，翼尖保护面颊，翻过背部后展开尾羽平衡。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.04, 2.18, 2.36),
  angles: [
    Array.of(0, 67, 145, 195, 241, 345),
    Array.of(0, 58, 149, 193, 247, 344),
    Array.of(0, 61, 148, 196, 241, 342)
  ],
  flex: Array.of(7, 4, 8, 9, 2),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.16, 12, -5, 0.05, -0.87),
    Array.of(0.26, 61, -9, 0.04, -0.38),
    Array.of(0.37, 132, -8, -0.016, 0.45),
    Array.of(0.5, 184, 0, 0.038, 0.71),
    Array.of(0.61, 212, 6, 0.049, -0.26),
    Array.of(0.74, 286, 9, 0.007, 0.8),
    Array.of(0.86, 347, 7, -0.036, 0.24),
    Array.of(0.94, 360, 2, 0.035, -0.2),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
