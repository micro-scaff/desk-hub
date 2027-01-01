/**
 * 从折线、回转和之字形中选一条示范路径，点位同时可供逐个点击。
 */
import type {
  IPoint
} from "@/shared/utils/geometry";

const paths = [
  [
    0,
    1,
    4,
    5
  ],
  [
    3,
    0,
    1,
    2,
    5
  ],
  [
    3,
    4,
    1,
    2
  ],
  [
    5,
    4,
    3,
    0,
    1
  ],
  [
    2,
    1,
    0,
    3,
    4
  ],
  [
    2,
    5,
    4,
    1,
    0
  ]
];

/**
 * 将不重复的路径点换算为可点击的局部坐标。
 * @param width 舞台的可用宽度。
 * @param sample 从零到一之间的随机数。
 * @returns 按要求顺序排列的目标点。
 */
export default function copyRoute(width: number, sample: number): IPoint[] {
  const route = paths[Math.floor(sample * paths.length) % paths.length];

  return route.map(index => {
    return {
      x: (index % 3 + .5) * width / 3,
      y: index < 3 ? 30 : 90
    };
  });
}
