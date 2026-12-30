import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";
import type {
  TDrawingTool
} from "@/shared/capture/utils/drawing";

import PinToolbar from "../PinToolbar/PinToolbar";
import PinEditor from "../PinEditor/PinEditor";
import PinCard from "../PinCard/PinCard";
import PinSelect from "../PinSelect/PinSelect";
import PinSize from "../PinSelect/PinSize";
import usePinState from "../../hooks/usePinState";
import usePinCommands from "../../hooks/usePinCommands";
import usePinGestures from "../../hooks/usePinGestures";
import usePinImage from "../../hooks/usePinImage";
import addPinInput from "../../utils/pin/addPinInput";
import styles from "./PinWindow.module.css";

interface IDecoded {
  element: HTMLImageElement;
  revision: number;
}

/**
 * 协调独立贴图窗口的内容解码、手势与编辑模式。
 * @returns 图片或卡片贴图及其交互控件。
 */
export default function PinWindow(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);

  const ref = useRef<HTMLImageElement>(null);

  const [
    image,
    setImage
  ] = useState<IDecoded>();

  const [
    initialTool,
    setInitialTool
  ] = useState<TDrawingTool>("pen");

  const {
    state, source
  } = usePinState();

  const {
    notice, setNotice, mode, cancel, run
  } = usePinCommands(state, Boolean(image && state?.revision === image.revision));

  usePinGestures(rootRef, run);
  const style = usePinImage(ref, state, Boolean(mode));

  const {
    pin
  } = window.deskHub;

  useEffect(() => {
    if (mode === "annotate") {
      return;
    }

    const paste = (event: ClipboardEvent): void => {
      void addPinInput(event, setNotice);
    };

    window.addEventListener("paste", paste);

    return () => {
      window.removeEventListener("paste", paste);
    };
  }, [
    mode,
    setNotice
  ]);

  return (
    <div
      ref={rootRef}
      className={styles.frame}
      aria-label={t("screenshot:desktopPin")}
      data-selected={state?.selected}
      data-bg={state?.background}
      onDrop={event => {
        if (mode === "annotate") {
          event.preventDefault();
        } else {
          void addPinInput(event, setNotice);
        }
      }}
      onDragOver={event => {
        event.preventDefault();
      }}
      onDoubleClick={event => {
        if (!mode && !(event.target as HTMLElement).closest("button,input,textarea,[data-control],[data-floating-panel]")) {
          pin.close();
        }
      }}>
      {source && (
        <img
          key={source.revision}
          src={source.url}
          ref={ref}
          style={style}
          alt={t("screenshot:desktopPin")}
          draggable={false}
          onLoad={event => {
            setImage({
              element: event.currentTarget,
              revision: source.revision
            });
            pin.ready(true);
          }}
          onError={() => {
            pin.ready(false);
          }} />
      )}

      {state?.card && (
        <PinCard
          card={state.card}
          notice={setNotice} />
      )}

      {state && !mode && (
        <PinToolbar
          state={state}
          draw={tool => {
            setInitialTool(tool);
            void run("annotate");
          }}
          run={run} />
      )}

      {state && mode === "size" && (
        <PinSize
          state={state}
          cancel={cancel}
          notice={setNotice} />
      )}

      {mode === "annotate" && image && (
        <PinEditor
          image={image.element}
          revision={image.revision}
          initialTool={initialTool}
          cancel={cancel}
          notice={setNotice} />
      )}

      {mode && mode !== "size" && mode !== "annotate" && image && (
        <PinSelect
          mode={mode}
          image={image.element}
          cancel={cancel}
          notice={setNotice} />
      )}

      {notice && (
        <span
          role="status"
          className={styles.notice}>
          {notice}
        </span>
      )}
    </div>
  );
}
