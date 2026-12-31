import type {
  IAudioCheck
} from "../../types";
import recordSample from "./recordSample";

/**
 * 仅在手动检测时按录制设置申请麦克风，不主动请求摄像头。
 * @param options 输入设备与声音处理选项。
 * @param signal 中断迟到的授权结果或进行中的试录。
 * @param progress 实时音量和剩余秒数。
 * @returns 临时的五秒试录。
 */
export default async function checkMicrophone(
    options: Pick<IAudioCheck, "micId" | "echo" | "denoise">,
    signal: AbortSignal,
    progress: Parameters<typeof recordSample>[2]
): Promise<Blob> {
  signal.throwIfAborted();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: options.micId ? {
        exact: options.micId
      } : undefined,
      echoCancellation: options.echo ?? true,
      noiseSuppression: options.denoise ?? true,
      autoGainControl: false
    }
  });

  return recordSample(stream, signal, progress);
}
