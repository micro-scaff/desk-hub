import readLevel from "../../utils/audio/readLevel";
import requestScreen from "../../recorder/requestScreen";

async function open(signal: AbortSignal): Promise<MediaStream> {
  const api = window.deskHub.recorder;

  const token = crypto.randomUUID();

  const revoke = (): void => {
    void api.probe(token, false).catch(() => {

      // 窗口退出时主进程也会撤销临时授权。
    });
  };

  signal.throwIfAborted();
  signal.addEventListener("abort", revoke, {
    once: true
  });

  try {
    await api.probe(token, true);
    signal.throwIfAborted();

    return await requestScreen(1, true);
  } finally {
    signal.removeEventListener("abort", revoke);
    revoke();
  }
}

/**
 * 通过与录屏相同的回环通道读取五秒系统声音电平。立即丢弃视频，不编码或回放音频。
 * @param signal 离开设置或取消时停止检测。
 * @param progress 返回实时音量和剩余秒数。
 * @returns 观察期间是否有持续的可听信号。
 */
export default async function probe(signal: AbortSignal, progress: (level: number, seconds: number) => void): Promise<boolean> {
  const stream = await open(signal);

  let context: AudioContext | undefined;

  let timer: ReturnType<typeof setInterval> | undefined;

  let abort: (() => void) | undefined;

  try {
    signal.throwIfAborted();

    for (const track of stream.getVideoTracks()) {
      track.stop();
    }

    const [
      input
    ] = stream.getAudioTracks();

    if (!input || input.readyState !== "live") {
      throw new Error("未获得音频轨道。");
    }

    context = new AudioContext();
    const meter = context.createAnalyser();

    const samples = new Float32Array(meter.fftSize);

    context.createMediaStreamSource(stream).connect(meter);
    const audio = context;

    return await new Promise<boolean>((resolve, reject) => {
      abort = () => {
        reject(signal.reason);
      };

      signal.addEventListener("abort", abort, {
        once: true
      });

      void audio.resume().then(() => {
        if (signal.aborted) {
          return;
        }

        const end = performance.now() + 5000;

        let audible = 0;

        progress(0, 5);
        timer = setInterval(() => {
          if (input.readyState !== "live") {
            reject(new Error("系统声音断开。"));

            return;
          }

          const level = readLevel(meter, samples);

          if (level > 0.1) {
            audible++;
          }

          const remaining = end - performance.now();

          if (remaining <= 0) {
            resolve(audible >= 2);
          } else {
            progress(level, Math.ceil(remaining / 1000));
          }
        }, 80);
      }).catch(reject);
    });
  } finally {
    if (abort) {
      signal.removeEventListener("abort", abort);
    }

    clearInterval(timer);
    void context?.close();

    for (const track of stream.getTracks()) {
      if (track.readyState !== "ended") {
        track.stop();
      }
    }
  }
}
