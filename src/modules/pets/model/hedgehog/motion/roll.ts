/** 栗子收成刺球，翻过背部后逐渐舒展，鼻尖最后探出。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.62, 1.8, 1.96),
  angles: [
    Array.of(0, 60, 139, 197, 243, 344)
  ],
  flex: Array.of(3, 3, 2, 0, 2),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.15, 8, -9, 0.06, -0.9),
    Array.of(0.29, 82, -18, 0.03, -0.3),
    Array.of(0.47, 171, -3, 0.01, 0.5),
    Array.of(0.62, 247, 8, 0.015, -0.2),
    Array.of(0.79, 337, 16, 0.026, 0.39),
    Array.of(0.91, 360, 5, 0.02, 0.44),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
