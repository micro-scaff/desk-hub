import {
  useEffect,
  useState
} from "react";

import {
  documentActions
} from "@/shared/contracts/tools";

type TDocument = keyof typeof documentActions;
type TMode<K extends TDocument> = (typeof documentActions)[K][number];

/**
 * 记住每个文档工具上次使用的功能，首次打开或记录失效时选择首项。
 * @param tool 文档工具编号。
 * @returns 当前功能和切换方法。
 */
export default function useDocumentMode<K extends TDocument>(tool: K): [TMode<K>, (next: TMode<K>) => void] {
  const key = `desk-hub.document.${tool}`;

  const [
    mode,
    setMode
  ] = useState<TMode<K>>(() => {
    const modes: readonly TMode<K>[] = documentActions[tool];

    try {
      const saved = localStorage.getItem(key);

      return modes.find(item => {
        return item === saved;
      }) ?? modes[0];
    } catch {
      return modes[0];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, mode);
    } catch {

      // 本地存储不可用时，仍保留本次会话的选择。
    }
  }, [
    key,
    mode
  ]);

  return [
    mode,
    setMode
  ];
}
