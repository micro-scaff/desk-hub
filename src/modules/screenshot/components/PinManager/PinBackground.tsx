import type {
  JSX
} from "react";

import type TPinBackground from "../../types/TPinBackground";
import type TPinManage from "../../types/TPinManage";
import styles from "./PinManager.module.css";

interface IProps {
  background: TPinBackground;
  manage: (action: TPinManage) => void;
}

export default function PinBackground({
  background, manage
}: IProps): JSX.Element {
  return (
    <div className={styles.row}>
      <label>
        透明区域背景
        {" "}

        <select
          aria-label="全局贴图背景"
          value={background}
          onChange={event => {
            manage({
              kind: "background",
              value: event.target.value as TPinBackground
            });
          }}>
          <option value="light">浅色棋盘格</option>
          <option value="dark">深色棋盘格</option>
          <option value="glass">透明可拖动</option>
          <option value="pass">透明穿透</option>
        </select>
      </label>

      <button
        onClick={() => {
          manage({
            kind: "showAll"
          });
        }}>
        显示全部贴图
      </button>
    </div>
  );
}
