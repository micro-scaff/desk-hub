import {
  useState
} from "react";

import {
  ColorField
} from "@/shared/components";
import {
  describeError
} from "@/shared/utils/image";
import Modal from "@/shared/capture/components/OutputMenu/Modal";

import createWhiteboard from "./createWhiteboard";
import styles from "./Workspace.module.css";

const presets = [
  "1280x720",
  "1920x1080",
  "1080x1080"
].map(item => {
  return item.split("x").map(Number);
});

interface IProps {
  inline: boolean;
  close: () => void;
  create: (file: Blob) => void;
}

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

            <ColorField
              label="背景色"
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

            <span>透明白板</span>
          </label>
        </div>

        {message ? (
          <p role="alert">
            {message}
          </p>
        ) : (
          <p>
            {inline ? "可选择常用尺寸或输入宽高，透明背景保存为 PNG 时会保留。" : "新白板将替换当前画布，透明区域以棋盘格预览。"}
          </p>
        )}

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
