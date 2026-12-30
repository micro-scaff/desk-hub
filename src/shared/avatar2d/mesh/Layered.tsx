import {
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import useAvatarCanvas from "../useAvatarCanvas";
import prepare from "./prepare";

type TProps = IAvatarProps & {
  load: (kind: IAvatarProps["kind"]) => Promise<Parameters<typeof prepare>[0]>;
};

type TSession = Awaited<ReturnType<typeof prepare>>;

function Surface(props: TProps & { session: TSession }): JSX.Element {
  const {
    session
  } = props;

  const mount = useMemo((): Parameters<typeof useAvatarCanvas>[1] => {
    return canvas => {
      return {
        paint(input, delta, size) {
          session.paint(canvas, input, delta, Math.min(size, input.scene === "desktop" ? 224 : 320));
        }
      };
    };
  }, [
    session
  ]);

  const ref = useAvatarCanvas(props, mount);

  return (
    <canvas
      ref={ref}
      aria-hidden="true" />
  );
}

/**
 * 在二维降级时保留物种专属的网格、染色和姿态，不启用显卡渲染。
 * @param props 当前视图输入及资源获取函数。
 * @returns 解码完成后挂载的唯一绘制表面。
 */
export default function Layered(props: TProps): JSX.Element | null {
  const {
    kind, load, onError
  } = props;

  const errorRef = useRef(onError);

  const [
    session,
    setSession
  ] = useState<TSession>();

  useEffect(() => {
    errorRef.current = onError;
  }, [
    onError
  ]);
  useEffect(() => {
    let active = true;

    void load(kind).then(async source => {
      if (!active) {
        return;
      }

      const ready = await prepare(source);

      if (active) {
        setSession(ready);
      }
    }).catch(() => {
      if (active) {
        errorRef.current?.("无法加载卡通形象");
      }
    });

    return () => {
      active = false;
    };
  }, [
    kind,
    load
  ]);

  return session ? (
    <Surface
      {...props}
      session={session} />
  ) : null;
}
