import type {
  ComponentProps,
  JSX
} from "react";

import t from "@/i18";

import type IAvatarModule from "../../contracts/IAvatarModule";
import styles from "../../../components/CoatEditor.module.css";
import preset from "../config/preset";
import valid from "../config/valid";

const fields = [
  "base",
  "ink",
  "eyes",
  "nose"
] as const;

const areas = [
  "chest",
  "belly",
  "paws",
  "tip"
] as const;

/**
 * 在独立草稿上调整猫狗花色，随机时仅修改种子，保留自选颜色。
 * @param props 编辑器会话。
 * @param props.kind 当前猫狗身份。
 * @param props.parameters 当前草稿。
 * @param props.change 更新草稿参数。
 * @returns 配色与花纹面板。
 */
export default function Editor({
  kind, parameters, change
}: ComponentProps<IAvatarModule["Editor"]>): JSX.Element {
  const coat = valid(parameters) ? parameters : preset(kind);

  const apply = (patch: Partial<typeof coat>): void => {
    change({
      ...coat,
      ...patch
    });
  };

  return (
    <div className={styles.form}>
      <div className={styles.grid}>
        {[
          "cream",
          "tea",
          "mist",
          "ginger"
        ].map((name, index) => {
          return (
            <button
              key={name}
              className="btn"
              type="button"
              onClick={() => {
                change(preset(kind, index));
              }}>
              {t(`pets:avatarArt_${name}`)}
            </button>
          );
        })}
      </div>

      <div className={styles.grid}>
        {fields.map(key => {
          return (
            <label key={key}>
              {t(`pets:avatarArt_${key}`)}

              <input
                type="color"
                value={coat[key]}
                onChange={event => {
                  apply({
                    [key]: event.target.value
                  });
                }} />
            </label>
          );
        })}

        {areas.map(key => {
          const name = t(`pets:avatarArt_${key}`);

          return (
            <div key={key}>
              <label>
                <input
                  type="checkbox"
                  checked={coat[key] !== ""}
                  onChange={event => {
                    apply({
                      [key]: event.target.checked ? preset(kind)[key] : ""
                    });
                  }} />

                {name}
              </label>

              <input
                type="color"
                aria-label={name}
                disabled={coat[key] === ""}
                value={coat[key] || preset(kind)[key]}
                onChange={event => {
                  apply({
                    [key]: event.target.value
                  });
                }} />
            </div>
          );
        })}
      </div>

      <label className={styles.row}>
        {t("pets:avatarArt_pattern")}

        <select
          value={coat.pattern}
          onChange={event => {
            apply({
              pattern: event.target.value
            });
          }}>
          {[
            "plain",
            "stripes",
            "spots",
            "patch"
          ].map(name => {
            return (
              <option
                key={name}
                value={name}>
                {t(`pets:avatarArt_${name}`)}
              </option>
            );
          })}
        </select>
      </label>

      {coat.pattern !== "plain" && (
        <>
          <label className={styles.row}>
            {t("pets:avatarArt_intensity")}

            <input
              type="range"
              min="0"
              max="100"
              value={coat.intensity}
              onChange={event => {
                apply({
                  intensity: event.target.valueAsNumber
                });
              }} />

            <output>
              {coat.intensity}
%
            </output>
          </label>

          <button
            type="button"
            className="btn"
            onClick={() => {
              apply({
                seed: Math.floor(Math.random() * 1_000_000)
              });
            }}>
            {t("pets:avatarArt_roll")}
          </button>
        </>
      )}

      <label className={styles.row}>
        {t("pets:avatarArt_fluffy")}

        <input
          type="checkbox"
          checked={coat.fluffy}
          onChange={event => {
            apply({
              fluffy: event.target.checked
            });
          }} />
      </label>
    </div>
  );
}
