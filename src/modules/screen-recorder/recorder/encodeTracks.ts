import type {
  ICallbacks,
  TTrack
} from "../types";

function codec(stream: MediaStream, bitrate: number): MediaRecorderOptions {
  const video = stream.getVideoTracks().length > 0;

  const mimeType = (video ? [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm"
  ] : [
    "audio/webm;codecs=opus",
    "audio/webm"
  ]).find(type => {
    return MediaRecorder.isTypeSupported(type);
  });

  if (!mimeType) {
    throw new Error("当前设备不支持 WebM 录制。");
  }

  return {
    mimeType,
    audioBitsPerSecond: 160_000,
    ...video && {
      videoBitsPerSecond: bitrate
    }
  };
}

/**
 * 各轨同一轮启动并独立按序写盘。停止时等待最后的 dataavailable 和全部写入回执。
 * @param streams 合成结果和两路等长的原始音轨。
 * @param bitrate 合成视频目标码率，单位为位每秒。
 * @param write 主进程追加分块的方法。
 * @param fail 编码或写盘失败后通知宿主停止采集。
 * @returns 统一控制所有编码器的接口。
 */
export default function encodeTracks(
    streams: Record<TTrack, MediaStream>,
    bitrate: number,
    write: ICallbacks["chunk"],
    fail: (error: Error) => void
): {
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => Promise<void>;
} {
  let failure: Error | undefined;

  let started = false;

  let stopping: Promise<void> | undefined;

  function abort(reason: unknown): void {
    if (failure) {
      return;
    }

    failure = reason instanceof Error ? reason : new Error(String(reason));
    fail(failure);
  }

  const encoders = (Object.keys(streams) as TTrack[]).map(name => {
    const stream = streams[name];

    const encoder = new MediaRecorder(stream, codec(stream, bitrate));

    let queue = Promise.resolve();

    let pending = 0;

    let running = false;

    const complete = new Promise<void>(resolve => {
      encoder.onstop = () => {
        resolve(queue);
      };
    });

    encoder.addEventListener("error", () => {
      abort(new Error("录制编码失败，请降低分辨率或帧率后再试。"));
    });

    encoder.ondataavailable = ({
      data
    }) => {
      if (data.size === 0 || failure) {
        return;
      }

      pending += data.size;

      // 控制滞留在渲染进程的分块数量，写盘过慢时保留已落盘的前缀。
      if (pending > 64 * 1024 * 1024) {
        abort(new Error("磁盘写入过慢，录制已停止。请改用本地磁盘或降低视频码率。"));

        return;
      }

      queue = queue.then(async () => {
        if (!failure) {
          await write(name, new Uint8Array(await data.arrayBuffer()));
        }
      }).catch(abort).finally(() => {
        pending -= data.size;
      });
    };

    return {
      start() {
        encoder.start(1000);
        running = true;
      },
      pause() {
        if (encoder.state === "recording") {
          encoder.pause();
        }
      },
      resume() {
        if (encoder.state === "paused") {
          encoder.resume();
        }
      },
      stop() {
        if (encoder.state !== "inactive") {
          encoder.stop();
        }

        return running ? complete : queue;
      }
    };
  });

  return {
    start(): void {
      if (started || stopping) {
        return;
      }

      started = true;

      for (const encoder of encoders) {
        encoder.start();
      }
    },
    pause(): void {
      for (const encoder of encoders) {
        encoder.pause();
      }
    },
    resume(): void {
      for (const encoder of encoders) {
        encoder.resume();
      }
    },
    stop(): Promise<void> {
      stopping ??= Promise.all(encoders.map(encoder => {
        return encoder.stop();
      })).then(() => {
        if (failure) {
          throw failure;
        }
      });

      return stopping;
    }
  };
}
