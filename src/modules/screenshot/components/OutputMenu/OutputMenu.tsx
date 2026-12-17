import {
  useState
} from "react";
import type {
  RefObject
} from "react";

import {
  Ellipsis,
  Frame,
  FolderDown,
  Send,
  ScanBarcode,
  Layers
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  IRect
} from "../../utils/geometry";
import type {
  TOutput
} from "../../types";
import compose from "../../utils/output/compose";
import frameStyle from "../../utils/output/frameStyle";
import ConfirmDraft from "./ConfirmDraft";
import Modal from "./Modal";
import FramePanel from "./FramePanel";
import CodeResults from "./CodeResults";
import styles from "./OutputMenu.module.css";

interface IProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  style: typeof frameStyle;
  change: (style: typeof frameStyle) => void;
  output: (action: TOutput, override?: typeof frameStyle) => Promise<void>;
  setNotice: (message: string) => void;
  busy: boolean;
}

export default function OutputMenu({
  canvas,
  selection,
  output,
  setNotice,
  style,
  change,
  busy
}: IProps): React.JSX.Element {
  const [
    open,
    setOpen
  ] = useState(false);

  const [
    scan,
    setScan
  ] = useState<HTMLCanvasElement>();

  const [
    draft,
    setDraft
  ] = useState(false);

  const [
    preview,
    setPreview
  ] = useState(style);

  function close(): void {
    setScan(undefined);
    setDraft(false);
    setOpen(false);
  }

  function run(action: TOutput): void {
    change(preview);
    close();
    void output(action, preview);
  }

  function read(): void {
    if (!selection || !canvas.current) {
      return;
    }

    try {
      setScan(compose(canvas.current, selection, {
        ...frameStyle,
        radius: preview.radius
      }).canvas);
    } catch (error) {
      close();
      setNotice(describeError(error));
    }
  }

  return (
    <>
      <button
        title="导出样式、快速保存与识码"
        aria-label="更多输出"
        aria-haspopup="dialog"
        disabled={!selection || busy}
        onClick={() => {
          setPreview(style);
          setOpen(true);
        }}>
        <Ellipsis />
      </button>

      {open && selection && (
        <Modal
          title={scan ? "二维码与条形码" : (draft ? "保存可编辑副本？" : "导出与识别")}
          close={close}>
          {scan ? (
            <CodeResults source={scan} />
          ) : (draft ? (
            <ConfirmDraft
              close={close}
              save={() => {
                run("draft");
              }} />
          ) : (
            <>
              <FramePanel
                canvas={canvas}
                selection={selection}
                style={preview}
                change={setPreview} />

              <div className={styles.actions}>
                <button
                  className="btn"
                  onClick={() => {
                    return run("quick");
                  }}>
                  <FolderDown />
                  快速保存
                </button>

                <button
                  className="btn"
                  onClick={read}>
                  <ScanBarcode />
                  识别二维码 / 条形码
                </button>

                <button
                  className="btn"
                  onClick={() => {
                    return setDraft(true);
                  }}>
                  <Layers />
                  保留可编辑副本
                </button>

                <button
                  className="btn"
                  onClick={() => {
                    return run("send");
                  }}>
                  <Send />
                  发送到应用
                </button>
              </div>

              <footer>
                <button
                  className="btn"
                  onClick={close}>
                  取消
                </button>

                <button
                  className="btn primary"
                  onClick={() => {
                    change(preview);
                    close();
                  }}>
                  <Frame />
                  应用样式
                </button>
              </footer>
            </>
          ))}
        </Modal>
      )}
    </>
  );
}
