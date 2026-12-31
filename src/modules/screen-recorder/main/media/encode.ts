import {
  copyFile,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import type {
  IExport,
  TTrack
} from "../../types";
import type createPainter from "./createPainter";
import scratch from "./scratch";
import ffmpeg from "./ffmpeg";
import mix from "./mix";
import clipFilter from "./clipFilter";
import subtitleTrack from "./subtitleTrack";

const codecs = {
  mp4: "-c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -movflags +faststart -c:a aac -b:a 192k",
  webm: "-c:v libvpx-vp9 -deadline good -cpu-used 5 -crf 29 -b:v 0 -c:a libopus -b:a 160k",
  gif: "-loop 0",
  wav: "-c:a pcm_s16le",
  mp3: "-c:a libmp3lame -q:a 2"
};

async function captions(dir: string, paths: string[], {
  draft
}: IExport, paint?: ReturnType<typeof createPainter>): Promise<string> {
  if (!paint) {
    throw new Error("请在主窗口打开字幕编辑器。");
  }

  const probe = await ffmpeg(dir, [
    "-i",
    paths[0],
    "-an",
    "-frames:v",
    "1",
    "-f",
    "null",
    "-"
  ], true);

  const dimensions = (/Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b/u).exec(probe);

  if (!dimensions) {
    throw new Error("未识别到画面尺寸，无法合成字幕。");
  }

  const width = Number(dimensions[1]);

  const height = Number(dimensions[2]);

  const label = `[${paths.length}:v]`;

  paths.push(await subtitleTrack(dir, draft, width, height, paint));

  return `${label}overlay=eof_action=repeat,`;
}

/**
 * 将编辑结果编码为独立媒体文件；直接导出原片时不使用外部程序。
 * @param input 已校验的轨道文件路径。
 * @param output 临时目标文件，带有输出格式后缀。
 * @param options 编辑草稿及导出选项。
 * @param audioOnly 是否为仅录音的素材。
 * @param paint 画面字幕渲染器。
 * @returns 编码完成后结束，不更改原文件。
 */
export default async function encode(
    input: Partial<Record<TTrack, string>> & { video: string }, output: string,
    options: IExport, audioOnly = false, paint?: ReturnType<typeof createPainter>
): Promise<void> {
  const {
    format, draft, burn
  } = options;

  if (format === "original") {
    await copyFile(input.video, output);

    return;
  }

  if (!Object.hasOwn(codecs, format)) {
    throw new Error("导出格式不支持。");
  }

  await scratch(async dir => {
    const video = !audioOnly && format !== "mp3" && format !== "wav";

    const audio = format !== "gif";

    if (!video && !audio) {
      throw new Error("音频不能导出为 GIF。");
    }

    const paths = [
      input.video
    ];

    const args: string[] = [];

    const filters: string[] = [];

    if (audio) {
      const source = mix(paths, draft, input.mic, input.system);

      filters.push(`${source + clipFilter(draft.ranges, true)}[a]`);
    }

    if (video) {
      const overlay = burn && draft.cues.length > 0 ? await captions(dir, paths, options, paint) : "";

      const gif = "fps=15,scale='min(iw,960)':-2:flags=lanczos,split[l][r];[l]palettegen=stats_mode=single[p];[r][p]paletteuse=new=1";

      const effect = format === "gif" ? gif : "pad=ceil(iw/2)*2:ceil(ih/2)*2";

      filters.push(`[0:v]${overlay}${clipFilter(draft.ranges, false)},${effect}[v]`);
    }

    for (const path of paths) {
      args.push("-i", path);
    }

    const graph = filters.join(";");

    if (graph.length > 20_000) {
      const command = join(dir, "filters.txt");

      await writeFile(command, graph);
      args.push("-/filter_complex", command);
    } else {
      args.push("-filter_complex", graph);
    }

    if (video) {
      args.push("-map", "[v]");
    }

    if (audio) {
      args.push("-map", "[a]");
    }

    if (format === "gif") {
      const total = draft.ranges.reduce((sum, range) => {
        return sum + range.end - range.start;
      }, 0);

      args.push("-t", total.toFixed(6));
    }

    args.push(...codecs[format].split(" "), output);

    try {
      await ffmpeg(dir, args);
    } catch (error) {
      if (!args.includes("-/filter_complex") || !String(error).includes("filter_complex")) {
        throw error;
      }

      // 较早的 FFmpeg 版本使用独立选项从文件加载滤镜图。
      args[args.indexOf("-/filter_complex")] = "-filter_complex_script";
      await ffmpeg(dir, args);
    }
  });
}
