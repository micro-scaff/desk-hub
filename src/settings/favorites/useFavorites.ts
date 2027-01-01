/**
 * 为主窗口的所有收藏入口同步乐观更新和保存结果。
 */
import {
  useRef,
  useState
} from "react";

import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

import sameFavorites from "./sameFavorites";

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
    pending,
    setPending
  ] = useState<{ before: TToolId[];
    next: TToolId[]; }>();

  const [
    error,
    setError
  ] = useState("");

  const revisionRef = useRef(0);

  // 保存调用可能早于设置广播完成。等待相应的新快照，避免旧列表短暂回显并打断键盘焦点。
  if (pending && saved !== pending.before && sameFavorites(saved, pending.next)) {
    setPending(undefined);
  }

  /**
   * 关闭上一次保存失败的提示。
   * @returns {void} 无返回值。
   */
  function dismissError(): void {
    setError("");
  }

  /**
   * 立即显示新顺序，仅反馈最后一次保存的结果。
   * @param next 提交的完整收藏列表。
   * @returns {void} 无返回值。
   */
  function change(next: TToolId[]): void {
    const revision = ++revisionRef.current;

    dismissError();
    setPending({
      before: saved,
      next
    });
    void window.deskHub.saveFavorites(next).catch(() => {
      if (revision !== revisionRef.current) {
        return;
      }

      setPending(undefined);
      setError(t("common:favoriteSaveFailed"));
    });
  }

  return {
    favorites: pending?.next ?? saved,
    error,
    change,
    dismissError
  };
}
