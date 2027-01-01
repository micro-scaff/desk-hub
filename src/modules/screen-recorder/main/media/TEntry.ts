/**
 * 描述本地索引额外保存的磁盘信息和封装状态。
 */
import type {
  IRecording
} from "../../types";

/**
 * 保存在用户私有索引中的录制记录。
 */
type TEntry = IRecording & {
  directory: string;
  folderKey: string;
  sealed: boolean;
};

export default TEntry;
