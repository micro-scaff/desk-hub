import {
  useEffect,
  useState
} from "react";

import type IPinState from "../types/IPinState";

interface ISource {
  url: string;
  revision: number;
}

/**
 * 订阅贴图窗口状态，只在内容版本变化时重新读取 PNG。
 * @returns 最新窗口状态与对应版本的图片资源。
 */
export default function usePinState(): {
  state?: IPinState;
  source?: ISource;
  } {
  const {
    pin
  } = window.deskHub;

  const [
    state,
    setState
  ] = useState<IPinState>();

  const [
    source,
    setSource
  ] = useState<ISource>();

  useEffect(() => {
    let pending = true;

    const off = pin.onState(value => {
      pending = false;
      setState(value);
    });

    void pin.
        state().
        then(value => {
          if (pending) {
            setState(value);
          }
        }).
        catch(() => {
          pin.ready(false);
        });

    return () => {
      pending = false;
      off();
    };
  }, [
    pin
  ]);
  const revision = state?.revision;

  const card = Boolean(state?.card);

  useEffect(() => {
    if (revision === undefined) {
      return;
    }

    if (card) {
      pin.ready(true);

      return;
    }

    let disposed = false;

    let current: string | undefined;

    void pin.
        image().
        then(png => {
          if (disposed) {
            return;
          }

          current = URL.createObjectURL(new Blob([
            new Uint8Array(png)
          ], {
            type: "image/png"
          }));
          setSource({
            url: current,
            revision
          });
        }).
        catch(() => {
          if (!disposed) {
            pin.ready(false);
          }
        });

    return () => {
      disposed = true;

      if (current) {
        URL.revokeObjectURL(current);
      }
    };
  }, [
    pin,
    revision,
    card
  ]);

  return {
    state,
    source
  };
}
