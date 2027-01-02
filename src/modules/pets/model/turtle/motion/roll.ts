/** 慢慢缩颈收足，硬壳承重，伸出后肢推动龟壳越过重心。 */
import type IRoll from "../../rig/types/IRoll";

/** 三龄时长、各视角在翻滚中的角度、关节随动和独立发力曲线。 */
const roll: IRoll = {
  times: Array.of(2.69, 2.93, 3.2),
  angles: [
    Array.of(0, 61, 147, 207, 246, 339)
  ],
  flex: Array.of(3, 6, 5, 1, 0.5),
  beats: [
    Array.of(0, 0, 0, 0, 0),
    Array.of(0.18, 4, -5, 0.012, -0.97),
    Array.of(0.32, 73, -12, 0.009, -0.83),
    Array.of(0.44, 158, -6, -0.005, 0.55),
    Array.of(0.54, 184, 1, 0.015, 0.89),
    Array.of(0.66, 211, 4, 0.005, -0.55),
    Array.of(0.73, 242, 7, 0.006, 1),
    Array.of(0.85, 333, 12, -0.006, 0.84),
    Array.of(0.92, 358, 6, 0.023, -0.15),
    Array.of(1, 360, 0, 0, 0)
  ]
};

export default roll;
