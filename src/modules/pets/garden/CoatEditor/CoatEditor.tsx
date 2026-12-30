import type {
  JSX
} from "react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";
import schema from "@/shared/avatar/config";

import type ICoatEditorProps from "./ICoatEditorProps";
import styles from "./CoatEditor.module.css";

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
export default function CoatEditor({
  kind, parameters, change
}: ICoatEditorProps): JSX.Element {
  const coat = schema.valid(parameters) ? parameters : schema.defaults(kind);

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
                change(schema.defaults(kind, index));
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
                      [key]: event.target.checked ? schema.defaults(kind)[key] : ""
                    });
                  }} />

                {name}
              </label>

              <input
                type="color"
                aria-label={name}
                disabled={coat[key] === ""}
                value={coat[key] || schema.defaults(kind)[key]}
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

        <Select
          label={t("pets:avatarArt_pattern")}
          value={coat.pattern}
          options={[
            "plain",
            "stripes",
            "spots",
            "patch"
          ].map(value => {
            return {
              value,
              label: t(`pets:avatarArt_${value}`)
            };
          })}
          onChange={pattern => {
            apply({
              pattern
            });
          }} />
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
