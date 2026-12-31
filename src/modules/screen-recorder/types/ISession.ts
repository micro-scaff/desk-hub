import type IOptions from "./IOptions";

/**
 * 可预览、启停与实时配置的连续采集会话。
 */
interface ISession {
  preview: MediaStream;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  update: (options: IOptions) => Promise<void>;
}

export default ISession;
