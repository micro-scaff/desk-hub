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
setTool: (name:IMark["tool"])=>void;
color: string;
setColor: (value:string)=>void;
text: string;
setText: (value:string)=>void;
undo: ()=>void;
clear: ()=>void;
}

/**
 * 选择标注类型、内容和颜色，随时撤销或结束本轮标注。
 * @param props 标注状态与操作。
 * @param props.tool 当前笔刷。
 * @param props.setTool 切换笔刷。
 * @param props.color 标注颜色。
 * @param props.setColor 设置颜色。
 * @param props.text 待添加文字。
 * @param props.setText 设置文字。
 * @param props.undo 撤销上一步。
 * @param props.clear 移除所有标注。
 * @returns 画笔工具条。
 */
export default function Ink({
  tool, setTool, color, setColor, text, setText, undo, clear
}:IProps): React.JSX.Element {
  return (
    <div className={styles.tools}>
      {names.map(name => {
        return (
          <button
            className={tool === name ? "btn primary" : "btn"}
            key={name}
            onClick={() => {
              setTool(name);
            }}>
            {message(name)}
          </button>
        );
      })}

      {tool === "text" && (
        <input
          type="text"
          value={text}
          placeholder={message("text")}
          aria-label={message("text")}
          onChange={event => {
            setText(event.target.value);
          }} />
      )}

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
          window.deskHub.recorder.submit();
        }}>
        {message("done")}
      </button>
    </div>
  );
}
