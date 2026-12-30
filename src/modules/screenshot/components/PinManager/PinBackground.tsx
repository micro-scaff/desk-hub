import type {
  JSX
} from "react";

import t from "@/i18";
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

/**
 * 选择贴图透明区域的预览背景，保留原图透明度。
 * @param props 当前背景及切换操作。
 * @param props.background 透明像素下方使用的预览样式。
 * @param props.manage 提交背景切换命令。
 * @returns 透明区域背景选择器。
 */
export default function PinBackground({
  background, manage
}: IProps): JSX.Element {
  return (
    <div className={styles.row}>
      <label>
        <span>
          {t("screenshot:transparentAreaBackground")}
        </span>

        <Select
          label={t("screenshot:globalPinBackground")}
          value={background}
          options={[
            {
              value: "light",
              label: t("screenshot:lightCheckerboard")
            },
            {
              value: "dark",
              label: t("screenshot:darkCheckerboard")
            },
            {
              value: "glass",
              label: t("screenshot:transparentAndDraggable")
            },
            {
              value: "pass",
              label: t("screenshot:transparentClickThrough")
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
        {t("screenshot:showAllPins")}
      </button>
    </div>
  );
}
