import {
  useSyncExternalStore
} from "react";

import devices from "../services/audio/devices";

/**
 * 订阅本机录音、播放设备与当前会话状态。
 * @returns 供录制、回放及设置检测共用的最新快照。
 */
export default function useAudioSettings(): ReturnType<typeof devices.snapshot> {
  return useSyncExternalStore(devices.subscribe, devices.snapshot);
}
