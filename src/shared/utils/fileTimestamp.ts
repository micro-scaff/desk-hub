/**
 * 将本地时间格式化为用于文件命名的年月日时分秒。
 * @param time 命名所用的本地日期和时间。
 * @returns 格式为 yyyyMMddHHmmss 的时间字符串。
 */
export default function fileTimestamp(time: Date): string {
  const year = String(time.getFullYear()).padStart(4, "0");

  const stamp = [
    time.getMonth() + 1,
    time.getDate(),
    time.getHours(),
    time.getMinutes(),
    time.getSeconds()
  ].map(value => {
    return String(value).padStart(2, "0");
  }).join("");

  return `${year}${stamp}`;
}
