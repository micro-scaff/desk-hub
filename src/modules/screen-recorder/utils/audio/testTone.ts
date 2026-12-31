/**
 * 在内存中生成低音量的单频脉冲试音。每个脉冲平滑渐入渐出，避免爆音。
 * @returns 用于检测扬声器的短单声道 WAV。
 */
export default function testTone(): Blob {
  const rate = 24_000;

  const length = rate * 2.4;

  const wav = new DataView(new ArrayBuffer(44 + length * 2));

  wav.setUint32(0, 0x52_49_46_46);
  wav.setUint32(4, 36 + length * 2, true);
  wav.setUint32(8, 0x57_41_56_45);
  wav.setUint32(12, 0x66_6D_74_20);
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, rate, true);
  wav.setUint32(28, rate * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  wav.setUint32(36, 0x64_61_74_61);
  wav.setUint32(40, length * 2, true);

  for (let index = 0; index < length; index++) {
    const seconds = index / rate;

    const phase = seconds % 0.8;

    const gain = Math.max(0, Math.min(1, phase / 0.03, (0.57 - phase) / 0.12));

    const sample = gain * 3000 * Math.sin(2 * Math.PI * 520 * seconds);

    wav.setInt16(44 + index * 2, sample, true);
  }

  return new Blob([
    wav.buffer
  ], {
    type: "audio/wav"
  });
}
