import {
  useEffect,
  useEffectEvent
} from "react";

import type {
  IFlow
} from "../types";

/**
 * 仅在组件挂载期间接收录制命令，调用最近一次渲染的操作与收尾方法。
 * @param action 悬浮条操作。
 * @param stop 释放并保存活动录制。
 * @returns {void} 无返回值。
 */
export default function useControls(action:IFlow["action"], stop:IFlow["stop"]):void {
  const handle = useEffectEvent(action);

  const dispose = useEffectEvent(stop);

  useEffect(() => {
    const unbind = window.deskHub.recorder.onAction(handle);

    return () => {
      unbind();void dispose();
    };
  }, []);
}
