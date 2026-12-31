/**
 * 在复用的时间域缓冲区计算均方根音量，将 -60 到 0 dBFS 映射到 0 至 1。
 * @param meter 检测用的分析节点。
 * @param samples 与节点缓冲区等长、可复用的采样数组。
 * @returns 当前电平占比。
 */
export default function readLevel(meter: AnalyserNode, samples: Float32Array<ArrayBuffer>): number {
  meter.getFloatTimeDomainData(samples);
  let energy = 0;

  for (const value of samples) {
    energy += value * value;
  }

  const rms = Math.sqrt(energy / samples.length);

  return Math.min(1, Math.max(0, 1 + Math.log10(rms) / 3));
}
