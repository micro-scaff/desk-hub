/**
 * 统一管理录屏采集、画面合成、分轨编码与设备释放。
 */
import type {
  ICallbacks,
  IOptions,
  ISession
} from "../types";
import composite from "./composite";
import encodeTracks from "./encodeTracks";
import mixer from "./mixer";
import playVideo from "./playVideo";
import requestScreen from "./requestScreen";
import scene from "./scene";

/**
 * 打开用户选择的音视频输入并开始本机预览。只在调用 start 后才写入分块和发送字幕样本。
 * @param options 开始预览时已确认的录制源、编码参数、音频设备及叠加效果。
 * @param callbacks 分块写入、图层读取、音频电平和异常通知。
 * @returns 可更新、暂停和安全收尾的单次会话。
 */
export default async function createRecorder(options: IOptions, callbacks: ICallbacks): Promise<ISession> {
  const context = new AudioContext({
    sampleRate: 48_000
  });

  const audio = mixer(context, callbacks, options);

  const layers = scene(options, callbacks.warning);

  let display: MediaStream | undefined;

  let video: HTMLVideoElement | undefined;

  let output: ReturnType<typeof composite> | undefined;

  let encoders: ReturnType<typeof encodeTracks> | undefined;

  let closing: Promise<void> | undefined;

  let interrupted = false;

  let updates = Promise.resolve();

  /**
   * 在画面失效或编码出错时只收尾一次，将停止原因带到回放界面。
   * @param error 采集或合成失败的原因。
   * @returns {void} 无返回值。
   */
  function ended(error?: Error): void {
    if (closing || interrupted) {
      return;
    }

    interrupted = true;

    if (error) {
      callbacks.warning(error.message);
    }

    callbacks.ended(error?.message);
  }

  async function close(): Promise<void> {
    const flush = encoders?.stop();

    output?.close();
    layers.close();
    audio.close();

    if (video) {
      video.srcObject = null;
    }

    const tracks = display?.getTracks() ?? [];

    for (const track of tracks) {
      track.stop();
    }

    await Promise.all([
      context.close(),
      flush
    ]);
  }

  function stop(): Promise<void> {
    closing ??= close();

    return closing;
  }

  try {
    if (options.mode !== "audio") {
      display = await requestScreen(options.fps, options.system && !options.appAudio);
      video = await playVideo(display);
    }

    await context.resume();
    await audio.update(options, display);
    await layers.update(options, video);
    const preview = new MediaStream(audio.combined.getAudioTracks());

    if (video && display) {
      const [
        screen
      ] = display.getVideoTracks();

      if (screen.readyState !== "live") {
        throw new Error("录制画面已关闭，请重新选择。");
      }

      screen.addEventListener("ended", () => {
        ended(new Error("录制画面已关闭。"));
      }, {
        once: true
      });
      output = composite(video, layers, callbacks.frame, ended);
      preview.addTrack(output.track);
    }

    return {
      preview,
      async start() {
        if (closing || interrupted || encoders) {
          throw new Error("请重新打开录制源后再试。");
        }

        encoders = encodeTracks({
          video: preview,
          system: audio.system,
          mic: audio.mic
        }, options.bitrate, callbacks.chunk, ended);
        encoders.start();
        audio.record(true);
      },

      /**
       * 暂停各编码轨后允许隐藏窗口停止画面合成。
       * @returns {void} 无返回值。
       */
      pause() {
        if (!encoders || closing) {
          return;
        }

        encoders.pause();
        output?.pause();
        audio.record(false);
      },

      /**
       * 遮挡和尺寸检查通过后才能继续编码。
       * @returns {void} 无返回值。
       */
      resume() {
        if (!encoders || closing || (output && !output.resume())) {
          return;
        }

        encoders.resume();
        audio.record(true);
      },
      stop,
      update(next) {
        const job = updates.then(async () => {
          if (closing) {
            return;
          }

          await audio.update(next);

          if (!closing) {
            await layers.update(next, video);
          }
        });

        // 设备切换应按顺序生效，失败只传给当前更新的发起者。
        updates = job.catch(() => {
          return undefined;
        });

        return job;
      }
    };
  } catch (error) {
    await stop();

    throw error;
  }
}
