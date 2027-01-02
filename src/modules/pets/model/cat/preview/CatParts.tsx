/** 在奶糖动作上临时覆盖选中的模型参数，可一键还原。 */
import type {
  JSX
} from "react";

import {
  RotateCcw
} from "lucide-react";

import t from "../../../i18";
import Slider from "../../../components/Slider";
import type IModelPreview from "../../../garden/preview/IModelPreview";
import styles from "./CatParts.module.css";

type TDebug = NonNullable<IModelPreview["debug"]>;

interface IProps {
  debug: TDebug;
  change: (next: TDebug) => void;
}

const parts = [
  "head",
  "eyes",
  "open",
  "mouth",
  "tail",
  "paw"
] as const;

/**
 * 仅覆盖用户调节过的部位，允许其他部位继续执行原有动作。
 * @param props 已覆盖的参数和临时更新方法。
 * @returns 调试滑杆、骨架开关和还原按钮。
 */
export default function CatParts(props: IProps): JSX.Element {
  const {
    debug, change
  } = props;

  return (
    <div className={styles.parts}>
      <div className={styles.tools}>
        <label>
          <input
            data-cat-rig
            type="checkbox"
            checked={Boolean(debug.rig)}
            onChange={event => {
              change({
                ...debug,
                rig: event.currentTarget.checked
              });
            }} />

          {t("pets:catRig")}
        </label>

        <button
          data-cat-reset
          type="button"
          onClick={() => {
            change({});
          }}>
          <RotateCcw size={14} />
          {t("pets:resetCatParts")}
        </button>
      </div>

      {parts.map(part => {
        const direction = [
          "head",
          "eyes",
          "tail"
        ].includes(part);

        const value = debug[part];

        return (
          <label
            className={styles.control}
            key={part}>
            {t(`pets:catPart_${part}`)}

            <Slider
              data-cat-part={part}
              min={direction ? -1 : 0}
              max={1}
              step={.05}
              aria-label={t(`pets:catPart_${part}`)}
              aria-valuetext={value === undefined ? t("pets:catAuto") : undefined}
              value={value ?? (part === "open" ? 1 : 0)}
              onChange={event => {
                change({
                  ...debug,
                  [part]: event.currentTarget.valueAsNumber
                });
              }} />

            <span>
              {value === undefined ? t("pets:catAuto") : value.toFixed(2)}
            </span>
          </label>
        );
      })}
    </div>
  );
}
