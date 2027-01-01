/**
 * 装配截图画板，隔离各次取屏的图像与窗口提示。
 */
import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  ComponentType,
  JSX
} from "react";

import type IWindowHints from "@/shared/contracts/capture/IWindowHints";
import type IRect from "@/shared/utils/geometry/IRect";
import type {
  ISettings
} from "@/settings/schema";

import Editor from "../Editor/Editor";
import checkImage from "../../hooks/checkImage";
import useWindowHints from "./useWindowHints";
import CaptureContext from "./CaptureContext";
import styles from "./Overlay.module.css";

interface IFrame extends IWindowHints {
  source: string;
  decoded?: HTMLImageElement | HTMLCanvasElement;
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
  pendingHints?: Promise<IWindowHints>;
}

interface IProps {
  prefs: ISettings;
  ScrollSelection: ComponentType<{ source: string }>;
}

function release(frame?: IFrame): void {
  if (frame?.source) {
    URL.revokeObjectURL(frame.source);
  } else if (frame?.decoded instanceof HTMLCanvasElement) {
    frame.decoded.width = 0;
  }
}

/**
 * 管理当前屏幕的截图与同帧窗口数据。
 * @param props 截图偏好和滚动截图选区组件。
 * @returns 当前屏幕的截图浮层。
 */
export default function Overlay(props: IProps): JSX.Element {
  const {
    prefs, ScrollSelection
  } = props;

  const [
    frame,
    setFrame
  ] = useState<IFrame>();

  const [
    ratio,
    setRatio
  ] = useState<number>();

  const hints = useWindowHints(frame);

  const processingRef = useRef(false);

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

  /**
   * 刷新成功后同时替换图像和选窗提示，停止等待旧帧的候选窗口。
   * @param initial 需要保留的选区。
   * @returns 刷新处理完成的信号。
   */
  async function refresh(initial?: IRect): Promise<void> {
    if (!frame || processingRef.current) {
      return;
    }

    processingRef.current = true;
    let source = "";

    try {
      const next = await window.deskHub.capture.refreshFrame();

      ({
        source
      } = next);
      const img = await checkImage(source);

      if (frameRef.current !== frame) {
        return;
      }

      if (initial && (initial.x + initial.width > img.naturalWidth || initial.y + initial.height > img.naturalHeight)) {
        throw new Error("新画面尺寸已变化，无法保留当前选区。");
      }

      frameRef.current = {
        ...frame,
        pendingHints: undefined,
        source,
        windows: next.windows,
        cursor: next.cursor,
        decoded: img,
        initial
      };
      setFrame(frameRef.current);
    } finally {
      processingRef.current = false;

      if (source && frameRef.current?.source !== source) {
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
            ...hints,
            decoded: frame.decoded,
            ratio,
            processingRef,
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
