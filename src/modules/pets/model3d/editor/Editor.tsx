import type {
  ComponentProps,
  JSX
} from "react";

import t from "@/i18";

import styles from "../../components/CoatEditor.module.css";
import type IAvatarModule from "../../contracts/IAvatarModule";
import preset from "../config/preset";
import valid from "../config/valid";

/**
 * 调整模型支持的材质与庭院观察方向，桌面由行走方向控制。
 * @param props 当前编辑会话。
 * @param props.kind 角色身份。
 * @param props.parameters 草稿。
 * @param props.change 更新草稿。
 * @returns 三维形象调节面板。
 */
export default function Editor({
  kind, parameters, change
}: ComponentProps<IAvatarModule["Editor"]>): JSX.Element {
  const model = valid(parameters) ? parameters : preset(kind);

  return (
    <div className={styles.form}>
      <label className={styles.row}>
        {t("pets:avatarArt_rotation")}

        <input
          type="range"
          min={-180}
          max={180}
          step={1}
          value={model.angle}
          onChange={event => {
            change({
              ...model,
              angle: event.target.valueAsNumber
            });
          }} />

        <output>
          {`${model.angle}°`}
        </output>
      </label>

      <button
        type="button"
        className="btn"
        onClick={() => {
          change({
            ...model,
            angle: 0
          });
        }}>
        {t("pets:avatarArt_resetAngle")}
      </button>

      <div>
        {t("pets:avatarArt_rotationTip")}
      </div>

      <div className={styles.grid}>
        {([
          "base",
          "ink",
          "eyes",
          "nose",
          "ears",
          "chest",
          "paws"
        ] as const).map(key => {
          return (
            <label key={key}>
              {t(`pets:avatarArt_${key}`)}

              <input
                type="color"
                value={model[key]}
                onChange={event => {
                  change({
                    ...model,
                    [key]: event.target.value
                  });
                }} />
            </label>
          );
        })}
      </div>

      {([
        "pattern",
        "fluffy"
      ] as const).map(key => {
        return (
          <label
            className={styles.row}
            key={key}>
            {t(`pets:avatarArt_${key}`)}

            <input
              type="checkbox"
              checked={model[key]}
              onChange={event => {
                change({
                  ...model,
                  [key]: event.target.checked
                });
              }} />
          </label>
        );
      })}

      <small>
        {t("pets:gpuNote")}
      </small>
    </div>
  );
}
