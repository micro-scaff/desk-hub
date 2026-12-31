/**
 * 使用选定的扬声器播放短样本，输出设备失效时不将录音回放到其他设备。
 * @param sample 内存中的检测音或试录片段。
 * @param speakerId 输出设备编号，空值表示系统默认。
 * @param signal 用户停止检测、切页或关闭窗口时中断播放。
 * @returns 播放完毕或中断时释放临时地址并结束。
 */
export default async function playSample(sample: Blob, speakerId: string, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  const audio = new Audio();

  if (speakerId && speakerId !== "default") {
    await audio.setSinkId(speakerId);
    signal.throwIfAborted();
  }

  const url = URL.createObjectURL(sample);

  const handlers = new AbortController();

  try {
    await new Promise<void>((resolve, reject) => {
      const options = {
        signal: handlers.signal
      };

      signal.addEventListener("abort", () => {
        reject(signal.reason);
      }, options);

      audio.addEventListener("ended", () => {
        resolve();
      }, options);

      audio.addEventListener("error", () => {
        reject(new Error("无法播放检测声音。"));
      }, options);

      audio.src = url;
      void audio.play().catch(reject);
    });
  } finally {
    handlers.abort();
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(url);
  }
}
