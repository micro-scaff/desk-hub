/**
 * 字幕条目，时间按原片秒数计算。
 */
interface ICue {
  start: number;
  end: number;
  text: string;
}

export default ICue;
