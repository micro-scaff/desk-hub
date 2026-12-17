import {
  useState
} from "react";
import type {
  RefObject
} from "react";

import {
  Ellipsis,
  Frame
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
import ExportCommands from "./ExportCommands";
import OutputActions from "./OutputActions";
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
  overlay: boolean;
  canExtract: boolean;
}

export default function OutputMenu({
  canvas,
  selection,
  output,
  setNotice,
  style,
  change,
  busy,
  overlay,
  canExtract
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
        radius: (overlay ? preview : style).radius
      }).canvas);
    } catch (error) {
      close();
      setNotice(describeError(error));
    }
  }

  function editStyle(): void {
    setPreview(style);
    setOpen(true);
  }

  const panelTitle = overlay ? "导出与识别" : "导出样式";

  return (
    <>
      {overlay ? (
        <button
          title="导出样式、快速保存与识码"
          aria-label="更多输出"
          aria-haspopup="dialog"
          disabled={!selection || busy}
          onClick={editStyle}>
          <Ellipsis />
        </button>
      ) : (
        <OutputActions
          disabled={!selection || busy}
          canExtract={canExtract}
          output={output}
          read={read}
          editStyle={editStyle}
          confirmDraft={() => {
            setPreview(style);
            setDraft(true);
          }} />
      )}

      {(open || scan || draft) && selection && (
        <Modal
          title={scan ? "二维码与条形码" : (draft ? "保存可编辑副本？" : panelTitle)}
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

              {overlay && (
                <div className={styles.actions}>
                  <ExportCommands
                    run={run}
                    read={read}
                    confirmDraft={() => {
                      setDraft(true);
                    }} />
                </div>
              )}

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
