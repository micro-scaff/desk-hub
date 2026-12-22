import {
  useState
} from "react";
import type {
  RefObject
} from "react";

import {
  Frame
} from "lucide-react";

import t from "@/i18";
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
import OutputActions from "./OutputActions";
import ConfirmDraft from "./ConfirmDraft";
import Modal from "./Modal";
import FramePanel from "./FramePanel";
import CodeResults from "./CodeResults";

interface IProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  selection?: IRect;
  style: typeof frameStyle;
  change: (style: typeof frameStyle) => void;
  output: (action: TOutput) => Promise<void>;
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

  function read(): void {
    if (!selection || !canvas.current) {
      return;
    }

    try {
      setScan(compose(canvas.current, selection, {
        ...frameStyle,
        radius: style.radius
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

  return (
    <>
      <OutputActions
        overlay={overlay}
        disabled={!selection || busy}
        canExtract={canExtract}
        output={output}
        read={read}
        editStyle={editStyle}
        confirmDraft={() => {
          setDraft(true);
        }} />

      {(open || scan || draft) && selection && (
        <Modal
          title={scan ? t("common:qrCodesAndBarcodes") : (t((draft) ? "common:saveEditableCopy" : "common:exportStyle"))}
          close={close}>
          {scan ? (
            <CodeResults source={scan} />
          ) : (draft ? (
            <ConfirmDraft
              close={close}
              save={() => {
                close();
                void output("draft");
              }} />
          ) : (
            <>
              <FramePanel
                canvas={canvas}
                selection={selection}
                style={preview}
                change={setPreview} />

              <footer>
                <button
                  className="btn"
                  onClick={close}>
                  {t("common:cancel")}
                </button>

                <button
                  className="btn primary"
                  onClick={() => {
                    change(preview);
                    close();
                  }}>
                  <Frame />
                  {t("common:applyStyle")}
                </button>
              </footer>
            </>
          ))}
        </Modal>
      )}
    </>
  );
}
