import {
  useEffect,
  useState
} from "react";

import type {
  TPage
} from "@/shared/contracts/tools";

/**
 * 跟踪数据导入后各工具的重载次数，保留无关工具的编辑状态。
 * @returns 按页面区分的重载版本。
 */
export default function useImportedVersions(): Partial<Record<TPage, number>> {
  const [
    versions,
    setVersions
  ] = useState<Partial<Record<TPage, number>>>({});

  useEffect(() => {

    // 只重新加载导入的工具，其他已打开页面的预览与编辑状态保持不变。
    return window.deskHub.onImported(keys => {
      setVersions(previous => {
        const next = {
          ...previous
        };

        for (const key of keys) {
          next[key] = (next[key] ?? 0) + 1;
        }

        return next;
      });
    });
  }, []);

  return versions;
}
