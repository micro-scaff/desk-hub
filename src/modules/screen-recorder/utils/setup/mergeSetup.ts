/**
 * 统一合并录制配置，保持遮挡、来源和选区同步。
 */
import type {
  IConfig
} from "../../types";
import maskIssue from "./maskIssue";

/**
 * 只把本次操作涉及的字段写入最新配置，丢弃在旧来源或旧选区上完成的框选。
 * @param current 最新录制配置。
 * @param patch 本次操作修改的字段。
 * @param origin 操作开始时的配置，用于识别迟到的选区和遮挡更新。
 * @returns 合并后的录制配置，过期的框选操作直接返回当前配置。
 */
export default function mergeSetup(current: IConfig, patch: Partial<IConfig>, origin = current): IConfig {
  const stale = origin.mode !== current.mode || origin.sourceId !== current.sourceId || origin.region !== current.region;

  if (stale && (patch.region || patch.masks)) {
    return current;
  }

  if (patch.masks?.length && maskIssue(current, patch.maskSource ?? current.maskSource)) {
    return current;
  }

  const next = {
    ...current,
    ...patch
  };

  if (!patch.preset && [
    patch.fps,
    patch.height,
    patch.bitrate,
    patch.mic,
    patch.system,
    patch.duck,
    patch.auto,
    patch.highlight,
    patch.clicks
  ].some(item => {
    return item !== undefined;
  })) {
    next.preset = "custom";
  }

  const switched = next.mode !== current.mode;

  if (switched) {
    if (next.mode === "window" || current.mode === "window") {
      next.sourceId = "";
    }

    next.appAudio = false;
  }

  if (next.mode === "audio") {
    next.camera = false;
    next.burnLive = false;
  }

  if (switched || next.sourceId !== current.sourceId) {
    next.region = undefined;
    next.masks = [];
  } else if (next.region !== current.region) {
    next.masks = [];
  }

  if (next.masks.length === 0) {
    next.maskSource = undefined;
  }

  return next;
}
