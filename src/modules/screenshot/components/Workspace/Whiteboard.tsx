import {
  useState
} from "react";

import {
  canvasBytes,
  createSurface,
  describeError
} from "@/shared/utils/image";

import Modal from "../OutputMenu/Modal";
import styles from "./Workspace.module.css";

const presets = [
  "1280x720",
  "1920x1080",
  "1080x1080"
].map(item => {
  return item.split("x").map(Number);
});

interface IProps {
  close: () => void;
  create: (file: Blob) => void;
}

export default function Whiteboard({
  close, create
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
      const canvas = createSurface(width, height, transparent ? undefined : color);

      const data = await canvasBytes(canvas);

      canvas.width = 0;
      create(new Blob([
        new Uint8Array(data)
      ], {
        type: "image/png"
      }));
    } catch (error) {
      setMessage(describeError(error));
      setBusy(false);
    }
  }

  return (
    <Modal
      title="新建白板"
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
            <span>宽度（px）</span>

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
            <span>高度（px）</span>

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
            <span>背景色</span>

            <input
              type="color"
              disabled={transparent}
              value={color}
              onChange={event => {
                return setColor(event.target.value);
              }} />
          </label>

          <label>
            <input
              type="checkbox"
              checked={transparent}
              onChange={e => {
                return setTransparent(e.target.checked);
              }} />

            <span>透明白板</span>
          </label>
        </div>

        {message ? (
          <p role="alert">
            {message}
          </p>
        ) : <p>新白板将替换当前画布。透明区域以棋盘格预览，保存时保持透明。</p>}

        <footer>
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={close}>
            取消
          </button>

          <button
            className="btn primary"
            disabled={busy}>
            创建白板
          </button>
        </footer>
      </form>
    </Modal>
  );
}
