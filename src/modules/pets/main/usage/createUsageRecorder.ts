/** 记录已启用宠物的有效使用次数，未创建档案时不主动领养。 */
import {
  readHome
} from "../../services/storage";
import type {
  IPetHome
} from "../../types";
import {
  parseHome,
  recordUse
} from "../../domain";

/**
 * 由应用在一次业务操作成功后调用，停用或未领养时跳过。宠物数据故障不回滚原业务。
 * @param enabled 当前是否启用宠物。
 * @param save 写入共享档案并通知庭院和桌面。
 * @returns 无需传入操作内容的计次函数。
 */
export default function createUsageRecorder(enabled: () => boolean, save: (home: IPetHome) => void): () => void {
  return () => {
    if (!enabled()) {
      return;
    }

    try {
      const saved = readHome();

      if (saved === null) {
        return;
      }

      const now = Date.now();

      const home = parseHome(saved, now);

      const usage = recordUse(home.usage, now);

      if (home.usage !== usage) {
        save({
          ...home,
          usage
        });
      }
    } catch (error) {
      console.error(error);
    }
  };
}
