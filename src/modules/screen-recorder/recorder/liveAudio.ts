/**
 * 在 48 kHz 混音总线上取单声道样本，低通滤波后按三比一抽取。跨块保留相位，避免长时间录制后字幕漂移。
 * @param context 混音时钟，固定 48 kHz。
 * @param input 限幅后的混音。
 * @param receive 接收 16 kHz PCM 的实时转写回调。
 * @returns 解除采样连接的方法。
 */
export default function liveAudio(context: AudioContext, input: AudioNode, receive: (pcm: Float32Array) => void): () => void {
  const filter = context.createBiquadFilter();

  filter.type = "lowpass";
  filter.frequency.value = 7400;

  // 兼容 Electron 22；节点输出保持静音，避免系统回环再次采集混音。
  const processor = context.createScriptProcessor(4096, 1, 1);

  let offset = 0;

  processor.onaudioprocess = event => {
    const block = event.inputBuffer.getChannelData(0);

    const samples = new Float32Array(Math.ceil((block.length - offset) / 3));

    for (let i = 0; i < samples.length; i++) {
      samples[i] = block[offset];
      offset += 3;
    }

    offset -= block.length;
    receive(samples);
  };

  input.connect(filter);
  filter.connect(processor);
  processor.connect(context.destination);

  return () => {
    processor.onaudioprocess = null;
    processor.disconnect();
    filter.disconnect();
    input.disconnect(filter);
  };
}
