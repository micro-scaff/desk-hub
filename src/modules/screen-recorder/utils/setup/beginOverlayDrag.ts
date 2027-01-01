/**
 * 根据预览图中的命中目标区分新建、平移和缩放手势，所有结果相对录制区域归一化。
 */
import type {
  PointerEvent
} from "react";

import {
  clamp,
  rectangle,
  resize
} from "@/shared/capture/utils/geometry";
import selectionAt from "@/shared/capture/utils/drag/selectionAt";

import type {
  IMask,
  IOptions
} from "../../types";

interface IDrag {
  id: number;
  key: "cameraBox" | "watermarkBox" | "masks";
  index?: number;
  read: (event: PointerEvent, options: IOptions, source?: IOptions["maskSource"]) => IMask | undefined;
}

const bounds = {
  x: 0,
  y: 0,
  width: 1,
  height: 1
};

/**
 * 按下时锁定矩形和所属来源，预览与提交使用相同的指针换算。
 * @param event 预览容器接收的初始指针事件。
 * @param value 按下时的录制配置。
 * @param mask 是否编辑隐私遮挡。
 * @param source 当前加载的预览缩略图。
 * @param style 仅用于新建遮挡的样式。
 * @returns 已命中的手势，未命中可操作对象或预览不可见时为空。
 */
export default function beginOverlayDrag(
    event: PointerEvent<HTMLDivElement>,
    value: IOptions,
    mask: boolean,
    source?: IOptions["maskSource"],
    style?: Pick<IMask, "effect" | "color" | "strength">
): IDrag | undefined {
  const target = event.target as Element;

  const key = mask ? "masks" : target.closest<HTMLElement>("[data-move]")?.dataset.move;

  if (key !== "masks" && key !== "cameraBox" && key !== "watermarkBox") {
    return;
  }

  const match = mask ? target.closest<HTMLElement>("[data-mask-index]") : undefined;

  const index = match ? Number(match.dataset.maskIndex) : undefined;

  const initial = key === "masks" ? (index === undefined ? undefined : value.masks[index]) : value[key];

  const rect = event.currentTarget.getBoundingClientRect();

  if ((match && !initial) || !rect.width || !rect.height) {
    return;
  }

  const direction = match && target.closest<HTMLElement>("[data-direction]")?.dataset.direction;

  const {
    clientX, clientY
  } = event;

  const start = {
    x: clamp((clientX - rect.x) / rect.width, 0, 1),
    y: clamp((clientY - rect.y) / rect.height, 0, 1)
  };

  return {
    id: event.pointerId,
    key,
    index,

    /**
     * 保留按下位置与手柄中心的偏差，避免选中时矩形跳动。
     * @param next 当前指针位置。
     * @param options 最新配置，选区或遮挡列表已变时放弃原手势。
     * @param preview 最新预览缩略图，切换后不得提交旧位置。
     * @returns 有效区域及其样式，点击、退化选区或过期手势返回空。
     */
    read(next, options, preview) {
      const changed = value.mode !== options.mode || value.sourceId !== options.sourceId || value.region !== options.region;

      if (mask && (changed || source !== preview || value.masks !== options.masks)) {
        return;
      }

      if (match && Math.abs(next.clientX - clientX) < 2 && Math.abs(next.clientY - clientY) < 2) {
        return;
      }

      const dx = (next.clientX - clientX) / rect.width;

      const dy = (next.clientY - clientY) / rect.height;

      if (initial && !direction) {
        return selectionAt({
          type: "move",
          start: bounds,
          box: initial
        }, {
          x: dx,
          y: dy
        }, bounds, false);
      }

      const box = initial && direction ? resize(initial, direction, {
        x: clamp(initial.x + (direction.includes("e") ? initial.width : 0) + dx, 0, 1),
        y: clamp(initial.y + (direction.includes("s") ? initial.height : 0) + dy, 0, 1)
      }) : rectangle(start, {
        x: clamp((next.clientX - rect.x) / rect.width, 0, 1),
        y: clamp((next.clientY - rect.y) / rect.height, 0, 1)
      });

      if (box.width && box.height) {
        return {
          ...(initial ?? style),
          ...box
        };
      }
    }
  };
}
