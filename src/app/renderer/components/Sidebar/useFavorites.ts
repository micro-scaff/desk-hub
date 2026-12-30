import {
  startTransition,
  useOptimistic,
  useRef,
  useState
} from "react";

import type {
  TToolId
} from "@/shared/contracts/tools";

interface IFavorites {
  favorites: TToolId[];
  error: string;
  change: (next: TToolId[]) => void;
  dismissError: () => void;
}

/**
 * 列表先响应点击。主进程将落盘结果广播给应用，写入失败则回到已保存的顺序。
 * @param saved 设置中已保存的收藏顺序。
 * @returns 当前收藏列表、保存状态及编辑操作。
 */
export default function useFavorites(saved: TToolId[]): IFavorites {
  const [
    favorites,
    display
  ] = useOptimistic(saved);

  const [
    error,
    setError
  ] = useState("");

  const revisionRef = useRef(0);

  function dismissError(): void {
    setError("");
  }

  function change(next: TToolId[]): void {
    const revision = ++revisionRef.current;

    dismissError();
    startTransition(async () => {
      display(next);

      try {
        await window.deskHub.saveFavorites(next);
      } catch {
        if (revision === revisionRef.current) {
          setError("收藏保存失败，已恢复上次保存的顺序。");
        }
      }
    });
  }

  return {
    favorites,
    error,
    change,
    dismissError
  };
}
