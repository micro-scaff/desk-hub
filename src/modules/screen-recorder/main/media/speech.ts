import {
  readFile,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import type {
  IEngine,
  ICue
} from "../../types";
import ffmpeg from "./ffmpeg";
import run from "./run";
import scratch from "./scratch";

interface ISegment {
  offsets: {
    from: number;
    to: number;
  };
  text: string;
}

function pcm(data: Float32Array): Buffer {
  if (!(data instanceof Float32Array) || data.length === 0 || data.length > 480_000) {
    throw new Error("实时字幕的音频片段应在 30 秒内。");
  }

  const out = Buffer.alloc(44 + data.length * 2);

  out.write("RIFF");
  out.writeUInt32LE(out.length - 8, 4);
  out.write("WAVEfmt ", 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(16_000, 24);
  out.writeUInt32LE(32_000, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36);
  out.writeUInt32LE(out.length - 44, 40);
  data.forEach((x, i) => {
    const sample = Math.max(-1, Math.min(x, 1));

    return out.writeInt16LE(Math.round(sample * 32_767), 44 + i * 2);
  });

  return out;
}

/**
 * 在本地识别录制文件，或直接识别一段实时麦克风和系统音频的单声道混音。
 * @param engine 自动定位的本地语音程序和模型。
 * @param input 已验证的录制文件路径，或 16 kHz 浮点音频。
 * @returns 原始音频时间轴上的字幕。
 */
export default async function speech(engine: IEngine, input: string | Float32Array): Promise<ICue[]> {
  if (!engine.cli || !engine.model) {
    throw new Error("离线字幕暂不可用，请检查本地字幕状态。");
  }

  return scratch(async dir => {
    const wav = join(dir, "audio.wav");

    const output = join(dir, "captions");

    const live = typeof input !== "string";

    if (live) {
      await writeFile(wav, pcm(input));
    } else {
      await ffmpeg(dir, [
        "-i",
        input,
        "-vn",
        "-ar",
        "16000",
        "-ac",
        "1",
        "-c:a",
        "pcm_s16le",
        wav
      ]);
    }

    await run(engine.cli, [
      "-m",
      engine.model,
      "-l",
      "auto",
      "-np",
      "-nf",
      "-ml",
      "48",
      "-sow",
      "-oj",
      "-of",
      output,
      "-f",
      wav
    ], dir, live ? 45_000 : undefined);
    const result = JSON.parse(await readFile(`${output}.json`, "utf8")) as { transcription: ISegment[] };

    return result.transcription.map(({
      offsets, text
    }) => {
      return {
        start: offsets.from / 1000,
        end: offsets.to / 1000,
        text: text.trim()
      };
    }).filter(cue => {
      return cue.end > cue.start && cue.text.length > 0;
    });
  });
}
