import readLevel from "../../utils/audio/readLevel";

type TProgress = (level: number, remaining: number) => void;

function record(stream: MediaStream, meter: AnalyserNode, signal: AbortSignal, progress: TProgress): Promise<Blob> {
  const recorder = new MediaRecorder(stream);

  const chunks: Blob[] = [];

  const samples = new Float32Array(meter.fftSize);

  const end = performance.now() + 5000;

  const update = (): void => {
    const remaining = Math.ceil((end - performance.now()) / 1000);

    progress(readLevel(meter, samples), Math.max(1, remaining));
  };

  const stop = (): void => {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
  };

  let cancel: (() => void) | undefined;

  const timer = setTimeout(stop, 5000);

  const animation = setInterval(update, 80);

  return new Promise<Blob>((resolve, reject) => {
    cancel = () => {
      reject(signal.reason);
    };

    signal.addEventListener("abort", cancel, {
      once: true
    });

    recorder.ondataavailable = event => {
      chunks.push(event.data);
    };

    recorder.addEventListener("error", () => {
      reject(new Error("麦克风试录失败。"));
    }, {
      once: true
    });

    recorder.onstop = () => {
      const sample = new Blob(chunks, {
        type: recorder.mimeType
      });

      if (sample.size > 0 && stream.active) {
        resolve(sample);
      } else {
        reject(new Error("麦克风已断开或未返回声音。"));
      }
    };

    recorder.start();
    progress(0, 5);
  }).finally(() => {
    clearInterval(animation);
    clearTimeout(timer);

    if (cancel) {
      signal.removeEventListener("abort", cancel);
    }

    stop();
  });
}

/**
 * 将短试录保存在内存中，在开始回放前关闭电平采样和输入设备。
 * @param stream 待检测的纯音频流，返回时自动停止其所有轨道。
 * @param signal 用户中断信号。
 * @param progress 通知当前电平和剩余秒数。
 * @returns 本次试录片段。
 */
export default async function recordSample(stream: MediaStream, signal: AbortSignal, progress: TProgress): Promise<Blob> {
  let context: AudioContext | undefined;

  let released = false;

  function release(): void {
    if (released) {
      return;
    }

    released = true;

    for (const track of stream.getTracks()) {
      track.stop();
    }

    void context?.close();
  }

  try {
    signal.throwIfAborted();
    signal.addEventListener("abort", release, {
      once: true
    });
    context = new AudioContext();
    const source = context.createMediaStreamSource(stream);

    const meter = context.createAnalyser();

    meter.fftSize = 2048;
    source.connect(meter);
    await context.resume();
    signal.throwIfAborted();

    return await record(stream, meter, signal, progress);
  } finally {
    signal.removeEventListener("abort", release);
    release();
  }
}
