/** 图片统一按本地时间命名，批量输出时按秒顺延，不改变传入的日期。 */
export default function imageFileName(format: string, date = new Date(), offsetSeconds = 0): string {
  const time = new Date(date.getTime() + offsetSeconds * 1000);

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

  return `${year}${stamp}.${format}`;
}
