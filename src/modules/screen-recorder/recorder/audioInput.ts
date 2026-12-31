/**
 * 用独立的静音门控、原始录制轨和混音增益构建单路输入，总音量调整不改变分轨音量。
 * @param context 所有输入共用的采样时钟。
 * @param silence 空音源，即使尚未开麦也能与视频同时起录。
 * @param mix 混音输出节点。
 * @param lost 设备断开时的通知回调。
 * @returns 可替换设备、静音、调整混音和读取电平的单路录音通道。
 */
export default function audioInput(context: AudioContext, silence: AudioNode, mix: AudioNode, lost: () => void): {
  stream: MediaStream;
  active: () => boolean;
  connect: (track: MediaStreamTrack) => void;
  enable: (on: boolean) => void;
  level: () => number;
  gain: (value: number) => void;
  close: () => void;
} {
  const gate = context.createGain();

  const volume = context.createGain();

  const meter = context.createAnalyser();

  const raw = context.createMediaStreamDestination();

  meter.fftSize = 2048;
  const buffer = new Float32Array(meter.fftSize);

  silence.connect(gate);
  gate.connect(raw);
  gate.connect(meter);
  gate.connect(volume);
  volume.connect(mix);

  let source: MediaStreamAudioSourceNode | undefined;

  let input: MediaStreamTrack | undefined;

  let target = -1;

  function disconnect(): void {
    const track = input;

    input = undefined;
    source?.disconnect();
    source = undefined;
    track?.stop();
  }

  return {
    stream: raw.stream,
    active(): boolean {
      return input?.readyState === "live";
    },
    connect(track: MediaStreamTrack): void {
      const node = context.createMediaStreamSource(new MediaStream([
        track
      ]));

      disconnect();
      input = track;
      source = node;
      node.connect(gate);
      track.addEventListener("ended", () => {
        if (input === track && gate.gain.value > 0) {
          lost();
        }
      }, {
        once: true
      });
    },
    enable(on: boolean): void {
      gate.gain.value = on ? 1 : 0;

      // 关闭通路即释放采集设备，只保留由静音源驱动的时间轴。重新开启需重新取得输入。
      if (!on) {
        disconnect();
      }
    },
    level(): number {
      if (!input?.enabled || input.readyState !== "live") {
        return 0;
      }

      meter.getFloatTimeDomainData(buffer);
      let power = 0;

      for (const sample of buffer) {
        power += sample * sample;
      }

      return Math.min(1, Math.sqrt(power / buffer.length));
    },
    gain(value: number): void {
      if (target === value) {
        return;
      }

      volume.gain.setTargetAtTime(value, context.currentTime, target < 0 ? 0.001 : (value > target ? 0.15 : 0.025));
      target = value;
    },
    close(): void {
      disconnect();

      for (const track of raw.stream.getTracks()) {
        track.stop();
      }
    }
  };
}
