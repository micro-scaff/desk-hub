import findProgram from "./findProgram";
import run from "./run";

/**
 * 运行非交互式 FFmpeg，输入只允许本地资源。
 * @param dir 独立任务工作目录。
 * @param args 处理参数。
 * @param info 为探测与静音分析保留信息。
 * @param consume 可选的流式媒体输出回调。
 * @returns 过滤器和编码器日志。
 */
export default function ffmpeg(dir: string, args: string[], info = false, consume?: (data: Buffer) => void): Promise<string> {
  const bin = findProgram("ffmpeg");

  if (!bin) {
    throw new Error("未找到 FFmpeg，请安装 FFmpeg 或指定 DESKHUB_FFMPEG。原始录制仍可直接导出。");
  }

  return run(bin, [
    "-nostdin",
    "-hide_banner",
    "-nostats",
    "-loglevel",
    info ? "info" : "error",
    "-protocol_whitelist",
    "file,pipe",
    ...args
  ], dir, undefined, consume);
}
