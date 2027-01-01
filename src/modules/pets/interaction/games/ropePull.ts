/**
 * 将拔河操作换算为拉力进度，拖动和点按都可以完成。
 */
import {
  clamp
} from "@/shared/utils/geometry";

/**
 * 按当前角色所在一侧校正拉动方向，一次拖动最多赢得一半进度。
 * @param tension 当前进度百分比。
 * @param direction 拉动方向，向右为 1，向左为 -1。
 * @param pixels 此次水平拖动像素，短按时缺省。
 * @returns 落在零至一百之间的进度。
 */
export default function ropePull(tension: number, direction: number, pixels?: number): number {
  const gain = pixels === undefined ? 28 : clamp(Math.round(pixels * direction * .8), -30, 50);

  return clamp(tension + gain, 0, 100);
}
