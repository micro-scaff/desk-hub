import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import ScrollSelection from "../ScrollSelection/ScrollSelection";
import Editor from "../Editor/Editor";
import type {
  IRect
} from "../../utils/geometry";
import checkImage from "../../hooks/checkImage";
import CaptureContext from "./CaptureContext";
import styles from "./Overlay.module.css";

export default function Overlay(): JSX.Element {
  const [
    frame,
    setFrame
  ] = useState<{
    source: string;
    decoded?: HTMLImageElement;
    canExtract: boolean;
    scrolling: boolean;
    initial?: IRect;
  }>();

  const [
    ratio,
    setRatio
  ] = useState<number>();

  useEffect(() => {
    let source: string | undefined;

    let disposed = false;

    window.deskHub.capture.
        frame().
        then(result => {

          // 窗口可能在主进程返回画面之前关闭，此时无需再创建临时地址。
          if (disposed || !result) {
            return;
          }

          const {
            bytes, mime, canExtract, scrolling
          } = result;

          source = URL.createObjectURL(new Blob([
            bytes
          ], {
            type: mime
          }));
          setFrame({
            source,
            initial: result.initial,
            canExtract,
            scrolling
          });
        }).
        catch(() => {
          return window.deskHub.capture.cancel();
        });

    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (frame) {
        URL.revokeObjectURL(frame.source);
      }
    };
  }, [
    frame
  ]);

  async function refresh(initial?: IRect): Promise<void> {
    if (!frame) {
      return;
    }

    const {
      bytes, mime
    } = await window.deskHub.capture.refresh();

    const source = URL.createObjectURL(new Blob([
      bytes
    ], {
      type: mime
    }));

    try {
      const img = await checkImage(source);

      if (initial && (initial.x + initial.width > img.naturalWidth || initial.y + initial.height > img.naturalHeight)) {
        throw new Error("新画面尺寸已变化，无法保留当前选区。");
      }

      setFrame({
        ...frame,
        source,
        decoded: img,
        initial
      });
    } catch (error) {
      URL.revokeObjectURL(source);

      throw error;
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
