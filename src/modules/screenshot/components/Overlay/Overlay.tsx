import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import ScrollSelection from "../ScrollSelection/ScrollSelection";
import Editor from "../Editor/Editor";
import styles from "./Overlay.module.css";

export default function Overlay(): JSX.Element {
  const [
    frame,
    setFrame
  ] = useState<{
    source: string;
    canExtract: boolean;
    scrolling: boolean;
  }>();

  useEffect(() => {
    let source: string | undefined;

    let disposed = false;

    window.deskHub.capture.
        frame().
        then(({
          png, canExtract, scrolling
        }) => {

          // 窗口可能在主进程返回画面之前关闭，此时无需再创建临时地址。
          if (disposed) {
            return;
          }

          source = URL.createObjectURL(new Blob([
            new Uint8Array(png)
          ], {
            type: "image/png"
          }));
          setFrame({
            source,
            canExtract,
            scrolling
          });
        }).
        catch(() => {
          return window.deskHub.capture.cancel();
        });

    return () => {
      disposed = true;

      if (source) {
        URL.revokeObjectURL(source);
      }
    };
  }, []);

  async function extract(blob: Blob): Promise<void> {
    window.deskHub.capture.finish(new Uint8Array(await blob.arrayBuffer()), true);
  }

  return (
    <section className={styles.overlay}>
      {frame?.scrolling ? (
        <ScrollSelection source={frame.source} />
      ) : (
        frame && (
          <Editor
            source={frame.source}
            overlay
            onExtractText={frame.canExtract ? extract : undefined} />
        )
      )}
    </section>
  );
}
