/** 更新动态图形宿主的绘制请求。 */
import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX
} from "react";

import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import type start from "./runtime/start";

interface IProps extends IAvatarProps {
  grouped?: boolean;
  loading: () => void;
}

/**
 * 延迟导入 PixiJS 与离线图集，换色和切换动作时复用现有上下文。
 * @param props 宿主提供的输入及加载状态通知。
 * @returns 透明模型表面。
 */
export default function PixiAvatar(props: IProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const latestRef = useRef(props);

  const sessionRef = useRef<ReturnType<typeof start>>(undefined);

  useLayoutEffect(() => {
    const old = latestRef.current;

    latestRef.current = props;

    if (
      old.parameters !== props.parameters ||
      old.stage !== props.stage ||
      old.paused !== props.paused ||
      old.pose !== props.pose ||
      old.gesture !== props.gesture ||
      old.refreshKey !== props.refreshKey ||
      old.petting !== props.petting ||
      old.gait !== props.gait ||
      old.reduced !== props.reduced ||
      old.facing !== props.facing ||
      (props.preview && old.onReady !== props.onReady)
    ) {
      sessionRef.current?.refresh();
    }
  }, [
    props
  ]);
  useLayoutEffect(() => {
    const target = canvasRef.current;

    if (!target) {
      return;
    }

    let active = true;

    const fail = (): void => {
      if (active) {
        latestRef.current.onError?.("PixiJS");
      }
    };

    void import("./runtime/start").
        then(({
          default: mount
        }) => {
          if (active) {
            sessionRef.current = mount(
                target,
                () => {
                  return latestRef.current;
                },
                () => {
                  return latestRef.current.loading();
                },
                fail,
                latestRef.current.grouped
            );
          }
        }).
        catch(fail);

    return () => {
      active = false;
      sessionRef.current?.dispose();
      sessionRef.current = undefined;
    };
  }, []);

  return (
    <canvas
      data-renderer="pixi"
      ref={canvasRef}
      aria-hidden="true" />
  );
}
