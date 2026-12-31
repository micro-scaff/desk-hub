/**
 * 选择合适的容量单位，避免短录音显示为零。
 * @param bytes 各本地媒体轨道的总字节数。
 * @returns 带单位的简短容量。
 */
export default function formatSize(bytes: number): string {
  const units = [
    "B",
    "KB",
    "MB",
    "GB",
    "TB"
  ];

  let size = bytes;

  let index = 0;

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }

  return `${size.toFixed(index ? 1 : 0)} ${units[index]}`;
}
