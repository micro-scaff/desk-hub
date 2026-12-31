/**
 * 悬浮控制条显示的当前状态。
 */
interface IStatus {
  seconds: number;
  paused: boolean;
  system: boolean;
  mic: boolean;
  audioOnly: boolean;
  subtitle: string;
  notice: string;
  bytes: number;
  remaining: number;
  levels: number[];
}

export default IStatus;
