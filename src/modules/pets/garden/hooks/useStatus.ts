/** 让庭院跟随桌面状态和主动导航目标更新。 */
import {
  useEffect,
  useState
} from "react";

import bridge from "../../ipc/bridge";
import type {
  TPetKind
} from "../../types";

/**
 * 从桌面主动打开时读取目标身份，并同步临时隐藏和浮层故障。
 * @param active 庭院是否可见。
 * @param select 选中目标角色。
 * @returns 浮层状态。
 */
export default function useStatus(active:boolean, select:(id:TPetKind)=>void): {failed: boolean;
until: number;} | undefined {
  const api = bridge.pets;

  const [
    status,
    setStatus
  ] = useState<{failed: boolean;
until: number;}>();

  useEffect(() => {
    if (!active) {
      return;
    }

    const refresh = (): void => {
      void api.status().then(info => {
        setStatus(info);

        if (info.selected) {
          select(info.selected);
        }
      });
    };

    refresh();

    return api.onStatus(refresh);
  }, [
    active,
    select,
    api
  ]);

  return status;
}
