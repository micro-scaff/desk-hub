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
