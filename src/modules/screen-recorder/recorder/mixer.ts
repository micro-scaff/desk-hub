import type {
  ICallbacks,
  IOptions
} from "../types";
import audioInput from "./audioInput";
import liveAudio from "./liveAudio";
import requestScreen from "./requestScreen";

/**
 * 维护同一时间轴上的混合声和两条隔离的原始声轨，静音时输出等长的静音片段。
 * @param context 使用 48 kHz 的混音上下文。
 * @param callbacks 电平、设备异常和字幕语音回调。
 * @param initial 初始录制设置。
 * @returns 混音、单轨流以及更新与释放方法。
 */
export default function mixer(context: AudioContext, callbacks: ICallbacks, initial: IOptions): {
  update: (next: IOptions, display?: MediaStream) => Promise<void>;
  combined: MediaStream;
  system: MediaStream;
  mic: MediaStream;
  record: (on: boolean) => void;
  close: () => void;
} {
  const silence = context.createConstantSource();

  const mix = context.createDynamicsCompressor();

  const combined = context.createMediaStreamDestination();

  mix.threshold.value = -3;
  mix.knee.value = 4;
  mix.ratio.value = 12;
  mix.attack.value = 0.004;
  mix.release.value = 0.15;
  mix.connect(combined);
  silence.offset.value = 0;
  silence.start();
  const system = audioInput(context, silence, mix, () => {
    callbacks.warning("系统音频已断开，请检查输出设备和系统音频权限。");
  });

  const mic = audioInput(context, silence, mix, () => {
    callbacks.warning("麦克风已断开，请连接后重新开启。");
  });

  let options = initial;

  let micKey = "";

  let appOnly = initial.appAudio;

  let duckUntil = 0;

  let closed = false;

  let recording = false;

  let detach: (() => void) | undefined;

  function updateLive(): void {
    if (recording && options.live) {
      detach ??= liveAudio(context, mix, callbacks.pcm);
    } else {
      detach?.();
      detach = undefined;
    }
  }

  function meter(): void {
    const level = mic.level();

    const now = performance.now();

    if (level * options.micVolume > 0.022) {
      duckUntil = now + 430;
    }

    const duck = options.duck && now < duckUntil;

    system.gain(options.systemVolume * (duck ? 0.28 : 1));
    mic.gain(options.micVolume);
    callbacks.levels(Math.sqrt(system.level()), Math.sqrt(level));
  }

  const timer = window.setInterval(meter, 60);

  async function update(next: IOptions, display?: MediaStream): Promise<void> {
    const key = JSON.stringify([
      next.micId,
      next.echo,
      next.denoise
    ]);

    if (!next.system || appOnly !== next.appAudio) {
      system.enable(false);
    }

    if (!next.mic) {
      mic.enable(false);
    }

    if (next.system && (!system.active() || appOnly !== next.appAudio)) {
      const stream = next.appAudio ? await callbacks.appStream() : display ?? await requestScreen(1, true);

      if (stream !== display) {

        // 后开系统声仅保留声音，不能将额外的画面写入原录制。
        for (const track of stream.getVideoTracks()) {
          track.stop();
        }
      }

      const [
        track
      ] = stream.getAudioTracks();

      if (!track || track.readyState !== "live" || closed) {
        track?.stop();

        throw new Error(next.appAudio ? "无法获取该应用的音频。" : "系统音频不可用，请检查系统音频录制权限。");
      }

      system.connect(track);
      appOnly = next.appAudio;
    }

    if (next.mic && (!mic.active() || micKey !== key)) {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: next.micId ? {
            exact: next.micId
          } : undefined,
          echoCancellation: next.echo,
          noiseSuppression: next.denoise,
          autoGainControl: false
        }
      });

      const [
        track
      ] = stream.getAudioTracks();

      if (!track || track.readyState !== "live" || closed) {
        track?.stop();

        throw new Error("麦克风不可用，请检查输入设备和麦克风权限。");
      }

      mic.connect(track);
      micKey = key;
    }

    options = next;
    system.enable(next.system);
    mic.enable(next.mic);
    meter();
    updateLive();
  }

  return {
    update,
    combined: combined.stream,
    system: system.stream,
    mic: mic.stream,
    record(on: boolean): void {
      recording = on;
      updateLive();
    },
    close(): void {
      closed = true;
      detach?.();
      window.clearInterval(timer);
      silence.stop();
      mic.close();
      system.close();

      for (const track of combined.stream.getTracks()) {
        track.stop();
      }
    }
  };
}
