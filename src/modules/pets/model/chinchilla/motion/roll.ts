/** 云朵借尾巴配重翻过肩头，后足在仰卧时蹬两下，耳根缓慢复位。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(1.89, 2.08, 2.31),
  angles: [
    Array.of(0, 58, 134, 195, 245, 347)
  ],
  flex: Array.of(8, 8, 6, 13, 4),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.12, 6, -7, 0.09, -0.58),
    Array.of(0.25, 68, -11, 0.005, 0.85),
    Array.of(0.37, 152, -5, 0.02, -0.5),
    Array.of(0.48, 193, 2, 0.038, 0.96),
    Array.of(0.54, 204, 3, 0.06, -0.5),
    Array.of(0.62, 237, 6, 0.01, 0.74),
    Array.of(0.79, 334, 12, -0.068, 0.03),
    Array.of(0.92, 360, 2, 0.04, -0.3),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
