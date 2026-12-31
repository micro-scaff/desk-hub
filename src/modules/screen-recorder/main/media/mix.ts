import type {
  IDraft
} from "../../types";

/**
 * 保持原片混音，或在独立音轨上按编辑值重新混音并限制峰值。
 * @param paths 已按照输入顺序排列的源文件。
 * @param draft 分轨增益。
 * @param mic 可选麦克风轨道。
 * @param system 可选电脑内部音轨。
 * @returns 音频混音滤镜及输入标签。
 */
export default function mix(paths: string[], draft: IDraft, mic?: string, system?: string): string {
  if (draft.originalMix || (!mic && !system)) {
    return "[0:a]";
  }

  const steps: string[] = [];

  const labels: string[] = [];

  function add(file: string | undefined, volume: number): void {
    if (!file) {
      return;
    }

    if (!Number.isFinite(volume) || volume < 0 || volume > 2) {
      throw new Error("音量范围应为 0 到 200%。");
    }

    const index = paths.length;

    const label = `[mix${index}]`;

    paths.push(file);
    steps.push(`[${index}:a]volume=${volume}${label}`);
    labels.push(label);
  }

  add(mic, draft.micVolume);
  add(system, draft.systemVolume);

  // 旧版 FFmpeg 固定按轨道数归一化，补偿音量并避免短暂的尾部音量跳变。
  return `${steps.join(";")};${labels.join("")}amix=inputs=${labels.length}:duration=longest:dropout_transition=3600,volume=${labels.length},alimiter=limit=0.97:level=0,`;
}
