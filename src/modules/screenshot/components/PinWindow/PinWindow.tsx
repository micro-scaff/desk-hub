import {
  useEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import PinToolbar from "../PinToolbar/PinToolbar";
import PinCard from "../PinCard/PinCard";
import PinSelect from "../PinSelect/PinSelect";
import PinSize from "../PinSelect/PinSize";
import usePinState from "../../hooks/usePinState";
import usePinCommands from "../../hooks/usePinCommands";
import usePinGestures from "../../hooks/usePinGestures";
import usePinImage from "../../hooks/usePinImage";
import addPinInput from "../../utils/pin/addPinInput";
import styles from "./PinWindow.module.css";

export default function PinWindow(): JSX.Element {
  const rootRef = useRef<HTMLDivElement>(null);

  const ref = useRef<HTMLImageElement>(null);

  const [
    image,
    setImage
  ] = useState<HTMLImageElement>();

  const {
    state, url
  } = usePinState();

  const {
    notice, setNotice, mode, cancel, run
  } = usePinCommands(state);

  usePinGestures(rootRef, run);
  const style = usePinImage(ref, state, Boolean(mode));

  const {
    pin
  } = window.deskHub;

  useEffect(() => {
    const paste = (event: ClipboardEvent): void => {
      void addPinInput(event, setNotice);
    };

    window.addEventListener("paste", paste);

    return () => {
      window.removeEventListener("paste", paste);
    };
  }, [
    setNotice
  ]);

  return (
    <div
      ref={rootRef}
      className={styles.frame}
      aria-label="桌面贴图"
      data-selected={state?.selected}
      data-bg={state?.background}
      onDrop={event => {
        void addPinInput(event, setNotice);
      }}
      onDragOver={event => {
        event.preventDefault();
      }}
      onDoubleClick={event => {
        if (!mode && !(event.target as HTMLElement).closest("button,input,textarea,[data-control]")) {
          pin.close();
        }
      }}>
      {url && (
        <img
          src={url}
          ref={ref}
          style={style}
          alt="桌面贴图"
          draggable={false}
          onLoad={event => {
            setImage(event.currentTarget);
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
          run={run} />
      )}

      {state && mode === "size" && (
        <PinSize
          state={state}
          cancel={cancel}
          notice={setNotice} />
      )}

      {mode && mode !== "size" && image && (
        <PinSelect
          mode={mode}
          image={image}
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
