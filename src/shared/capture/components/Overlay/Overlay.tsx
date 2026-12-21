import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  ComponentType,
  JSX
} from "react";

import type {
  ISettings
} from "@/settings/schema";

import Editor from "../Editor/Editor";
import type {
  IRect
} from "../../utils/geometry";
import checkImage from "../../hooks/checkImage";
import CaptureContext from "./CaptureContext";
import styles from "./Overlay.module.css";

interface IFrame {
  source: string;
  decoded?: HTMLImageElement | HTMLCanvasElement;
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
}

function release(frame?: IFrame): void {
  if (frame?.source) {
    URL.revokeObjectURL(frame.source);
  } else if (frame?.decoded instanceof HTMLCanvasElement) {
    frame.decoded.width = 0;
  }
}

export default function Overlay({
  prefs, ScrollSelection
}: { prefs: ISettings;
ScrollSelection: ComponentType<{ source: string }>; }): JSX.Element {
  const [
    frame,
    setFrame
  ] = useState<IFrame>();

  const [
    ratio,
    setRatio
  ] = useState<number>();

  const frameRef = useRef<IFrame | undefined>(undefined);

  // React 提交新画面后才能释放旧底图。刷新过程中，旧编辑器仍可能绘制或导出。
  useEffect(() => {
    return () => {
      if (frameRef.current === frame) {
        frameRef.current = undefined;
      }

      release(frame);
    };
  }, [
    frame
  ]);

  useEffect(() => {
    let disposed = false;

    window.deskHub.capture.
        frame().
        then(result => {
          if (!result) {
            return;
          }

          // 组件卸载后迟到的画布或地址也要释放。
          if (disposed) {
            release(result);

            return;
          }

          frameRef.current = result;
          setFrame(result);
        }).
        catch(() => {
          if (!disposed) {
            window.deskHub.capture.cancel();
          }
        });

    return () => {
      disposed = true;

      // 卸载时可能还有已收到但尚未提交的画面。
      release(frameRef.current);
      frameRef.current = undefined;
    };
  }, []);

  async function refresh(initial?: IRect): Promise<void> {
    if (!frame) {
      return;
    }

    const source = await window.deskHub.capture.refresh();

    try {
      const img = await checkImage(source);

      if (frameRef.current !== frame) {
        return;
      }

      if (initial && (initial.x + initial.width > img.naturalWidth || initial.y + initial.height > img.naturalHeight)) {
        throw new Error("新画面尺寸已变化，无法保留当前选区。");
      }

      frameRef.current = {
        ...frame,
        source,
        decoded: img,
        initial
      };
      setFrame(frameRef.current);
    } finally {
      if (frameRef.current?.source !== source) {
        URL.revokeObjectURL(source);
      }
    }
  }

  async function extract(blob: Blob): Promise<void> {
    window.deskHub.capture.finish(new Uint8Array(await blob.arrayBuffer()), true);
  }

  return (
    <section className={styles.overlay}>
      {frame?.scrolling ? (
        <ScrollSelection source={frame.source} />
      ) : (
        frame && (
          <CaptureContext value={{
            initial: frame.initial,
            decoded: frame.decoded,
            ratio,
            setRatio,
            refreshShortcut: prefs.refreshShortcut,
            refresh
          }}>
            <Editor
              key={frame.source}
              source={frame.source}
              overlay
              onExtractText={frame.canExtract ? extract : undefined} />
          </CaptureContext>
        )
      )}
    </section>
  );
}
