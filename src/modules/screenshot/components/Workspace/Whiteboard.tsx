import {
  useState
} from "react";

import t from "@/i18";
import {
  ColorField
} from "@/shared/components";
import {
  describeError
} from "@/shared/utils/image";
import Modal from "@/shared/capture/components/OutputMenu/Modal";

import type IProps from "./IPropsWhiteboard";
import createWhiteboard from "./createWhiteboard";
import styles from "./Workspace.module.css";

const presets = [
  "1280x720",
  "1920x1080",
  "1080x1080"
].map(item => {
  return item.split("x").map(Number);
});

export default function Whiteboard({
  inline, close, create
}: IProps): React.JSX.Element {
  const [
    width,
    setWidth
  ] = useState(1280);

  const [
    height,
    setHeight
  ] = useState(720);

  const [
    color,
    setColor
  ] = useState("#ffffff");

  const [
    transparent,
    setTransparent
  ] = useState(false);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  async function submit(): Promise<void> {
    setBusy(true);

    try {
      create(await createWhiteboard(width, height, transparent ? undefined : color));
    } catch (error) {
      setMessage(describeError(error));
      setBusy(false);
    }
  }

  return (
    <Modal
      inline={inline}
      title={t("screenshot:newWhiteboard")}
      close={() => {
        if (!busy) {
          close();
        }
      }}>
      <form
        className={styles.form}
        onSubmit={event => {
          event.preventDefault();
          void submit();
        }}>
        <div className={styles.size}>
          <label>
            <span>
              {t("screenshot:widthPx")}
            </span>

            <input
              required
              type="number"
              min="1"
              max="16384"
              value={width || ""}
              onChange={e => {
                return setWidth(e.target.valueAsNumber);
              }} />
          </label>

          <span>×</span>

          <label>
            <span>
              {t("screenshot:heightPx")}
            </span>

            <input
              required
              type="number"
              min="1"
              max="16384"
              value={height || ""}
              onChange={e => {
                return setHeight(e.target.valueAsNumber);
              }} />
          </label>
        </div>

        <div className={styles.buttons}>
          {presets.map(([
            w,
            h
          ]) => {
            return (
              <button
                className="btn"
                type="button"
                key={w}
                onClick={() => {
                  setWidth(w);
                  setHeight(h);
                }}>
                {`${w} × ${h}`}
              </button>
            );
          })}
        </div>

        <div className={styles.buttons}>
          <label>
            <span>
              {t("screenshot:backgroundColor")}
            </span>

            <ColorField
              label={t("screenshot:backgroundColor")}
              disabled={transparent || busy}
              value={color}
              onChange={setColor} />
          </label>

          <label>
            <input
              type="checkbox"
              checked={transparent}
              onChange={e => {
                return setTransparent(e.target.checked);
              }} />

            <span>
              {t("screenshot:transparentWhiteboard")}
            </span>
          </label>
        </div>

        {message ? (
          <p role="alert">
            {message}
          </p>
        ) : (
          <p>
            {t((inline) ? "screenshot:chooseAPresetSizeOrEnterWidthAnd" : "screenshot:aNewWhiteboardReplacesTheCurrentCanvasTransparent")}
          </p>
        )}

        <footer>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={close}>
            {t("screenshot:cancel")}
          </button>

          <button
            className="btn primary"
            disabled={busy}>
            {t("screenshot:createWhiteboard")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
