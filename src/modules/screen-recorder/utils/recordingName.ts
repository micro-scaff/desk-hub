import fileTimestamp from "@/shared/utils/fileTimestamp";

/**
 * 生成录制开始时的本地时间名称，也可保留旧记录名称中的原始录制地时间。
 * @param source 开始时间戳或已有录制名称。
 * @returns yyyy-MM-dd HH:mm:ss 格式的自动名称，或用户原有的自定义名称。
 */
export default function recordingName(source: number | string): string {
  const raw = typeof source === "number" ? fileTimestamp(new Date(source)) : source;

  return raw.
      replace(/^录[屏音] (\d{4}-\d{2}-\d{2} \d{2})-(\d{2})-(\d{2})$/u, "$1:$2:$3").
      replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/u, "$1-$2-$3 $4:$5:$6");
}
