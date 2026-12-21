import type {
  JSX
} from "react";

import {
  Select
} from "@/shared/components";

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
        <span>透明区域背景</span>

        <Select
          label="全局贴图背景"
          value={background}
          options={[
            {
              value: "light",
              label: "浅色棋盘格"
            },
            {
              value: "dark",
              label: "深色棋盘格"
            },
            {
              value: "glass",
              label: "透明可拖动"
            },
            {
              value: "pass",
              label: "透明穿透"
            }
          ]}
          onChange={value => {
            manage({
              kind: "background",
              value: value as TPinBackground
            });
          }} />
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
