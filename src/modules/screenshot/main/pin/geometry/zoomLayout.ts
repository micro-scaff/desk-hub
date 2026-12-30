import type {
  Point,
  Rectangle,
  Size
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";

import type IPinLayout from "./IPinLayout";

// 窗口最少留出一块可拖动的区域。极细长的图片由页面等比例居中，短边只增加窗口留白。
const grip = 48;

function keepVisible(position: number, length: number, origin: number, available: number): number {
  const visible = Math.min(grip, available, length);

  return clamp(Math.round(position), origin + visible - length, origin + available - visible);
}

function moveEdge(origin: number, length: number, nextLength: number, ratio: number, cursor?: number): number {
  if (cursor === undefined) {

    // 两次分别取整，避免窗口在奇数、偶数宽度之间来回切换时每次都偏移一个像素。
    return origin + Math.floor(length / 2) - Math.floor(nextLength / 2);
  }

  // 以画面中心为基准，避免长图从有留白切到无留白时光标下的像素跳动。
  return cursor + (origin + length / 2 - cursor) * ratio - nextLength / 2;
}

function limitScale(size: Size, workArea: Rectangle, requested: number): number {
  const longest = Math.max(size.width, size.height);

  const shortest = Math.min(size.width, size.height);

  // 小图可抓取，长图缩到缩略图大小后仍允许继续放大查看局部。
  const minimum = Math.min(grip / shortest, (3 * grip) / longest);

  // 常规图片最多放大八倍。按边长和面积双重限制合成层，避免超长窗口耗尽显存。
  const workspaceLimit = Math.min(workArea.width / size.width, workArea.height / size.height) * 4;

  const pixelLimit = Math.sqrt(8_000_000 / size.width / size.height);

  const maximum = Math.min(Math.max(8, 4 * grip / longest), workspaceLimit, 6144 / longest, pixelLimit);

  return clamp(requested, Math.min(minimum, maximum), maximum);
}

/**
 * 围绕光标缩放贴图，未提供光标时保持窗口中心不动。
 * @param size 贴图原图的尺寸。
 * @param current 窗口当前的全局逻辑边界。
 * @param workArea 所属显示器的可用逻辑区域。
 * @param scale 期望的显示比例。
 * @param cursor 全局逻辑坐标中的缩放中心。
 * @returns 限制在工作区内的窗口边界与缩放比例。
 */
export default function zoomLayout(size: Size, current: Rectangle, workArea: Rectangle, scale: number, cursor?: Point): IPinLayout {
  const previous = Math.min(current.width / size.width, current.height / size.height);

  const next = limitScale(size, workArea, Number.isFinite(scale) ? scale : previous);

  const width = Math.max(grip, Math.round(size.width * next));

  const height = Math.max(grip, Math.round(size.height * next));

  const ratio = cursor && previous > 0 ? Math.min(width / size.width, height / size.height) / previous : 1;

  const x = moveEdge(current.x, current.width, width, ratio, cursor?.x);

  const y = moveEdge(current.y, current.height, height, ratio, cursor?.y);

  return {
    scale: next,
    bounds: {
      x: keepVisible(x, width, workArea.x, workArea.width),
      y: keepVisible(y, height, workArea.y, workArea.height),
      width,
      height
    }
  };
}
