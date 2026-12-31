/**
 * 将录制时长转换成时、分、秒。
 * @param seconds 单位为秒的非负时长。
 * @returns 适合计时器的等宽数值文本。
 */
export default function time(seconds:number):string {
  return [
    seconds / 3600,
    seconds / 60 % 60,
    seconds % 60
  ].map(n => {
    return Math.floor(n).toString().padStart(2, "0");
  }).join(":");
}
