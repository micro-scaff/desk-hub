import type {
  IRecording
} from "../../types";

/**
 * 保存在用户私有索引中的录制记录。
 */
type TEntry = IRecording & {
  directory: string;
  sealed: boolean;
};

export default TEntry;
