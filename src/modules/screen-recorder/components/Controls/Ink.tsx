/**
 * 提供录屏画笔、颜色和历史操作，文字内容在画面中输入。
 */
import type {
  IMark
} from "../../types";
import message from "../../utils/message";
import styles from "./controls.module.css";

const names = [
  "pen",
  "arrow",
  "box",
  "text"
] as const;

interface IProps {
  tool: IMark["tool"];
  setTool: (name: IMark["tool"]) => void;
  color: string;
  setColor: (value: string) => void;
  undo: () => void;
  clear: () => void;
  done: () => void;
}

/**
 * 选择标注类型和颜色，随时撤销或结束本轮标注。
 * @param props 标注状态与操作。
 * @param props.tool 当前笔刷。
 * @param props.setTool 切换笔刷。
 * @param props.color 标注颜色。
 * @param props.setColor 设置颜色。
 * @param props.undo 撤销上一步。
 * @param props.clear 移除所有标注。
 * @param props.done 结束标注并关闭浮层。
 * @returns 画笔工具条。
 */
export default function Ink({
  tool, setTool, color, setColor, undo, clear, done
}: IProps): React.JSX.Element {
  return (
    <div className={styles.tools}>
      {names.map(name => {
        return (
          <button
            className={tool === name ? "btn primary" : "btn"}
            key={name}
            aria-pressed={tool === name}
            onClick={() => {
              setTool(name);
            }}>
            {message(name)}
          </button>
        );
      })}

      <input
        type="color"
        aria-label={message("ink")}
        value={color}
        onChange={event => {
          setColor(event.target.value);
        }} />

      <button
        className="btn"
        onClick={() => {
          undo();
        }}>
        {message("undo")}
      </button>

      <button
        className="btn"
        onClick={() => {
          clear();
        }}>
        {message("clear")}
      </button>

      <button
        className="btn primary"
        title={message("hint")}
        onClick={() => {
          done();
        }}>
        {message("done")}
      </button>
    </div>
  );
}
