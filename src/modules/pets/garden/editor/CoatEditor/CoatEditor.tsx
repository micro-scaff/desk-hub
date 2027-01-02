/** 编辑当前宠物的配色、花纹和外观参数。 */
import type {
  JSX
} from "react";

import t from "../../../i18";
import Select from "../../../components/Select";
import schema from "../../../species/config";
import type ICoatEditorProps from "./ICoatEditorProps";
import Presets from "./Presets";
import catalog from "../../../species/catalog";
import ui from "../../../styles";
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
 * 在独立草稿上调整宠物外观，随机时仅修改种子，保留自选颜色。
 * @param props 编辑器会话。
 * @param props.kind 当前物种。
 * @param props.parameters 当前草稿。
 * @param props.change 更新草稿参数。
 * @returns 配色与花纹面板。
 */
export default function CoatEditor({
  kind, parameters, change
}: ICoatEditorProps): JSX.Element {
  const coat = schema.valid(parameters) ? parameters : schema.defaults(kind);

  const {
    regions
  } = catalog[kind];

  const region = (key: keyof typeof regions): string => {
    return t(`pets:avatarArt_${regions[key] ?? key}`);
  };

  const apply = (patch: Partial<typeof coat>): void => {
    change({
      ...coat,
      ...patch
    });
  };

  return (
    <div className={styles.form}>
      <Presets
        kind={kind}
        change={change} />

      <div className={styles.grid}>
        {fields.map(key => {
          if (regions[key] === false) {
            return null;
          }

          return (
            <label key={key}>
              {region(key)}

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
          if (regions[key] === false) {
            return null;
          }

          const name = region(key);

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
            className={ui.button}
            onClick={() => {
              apply({
                seed: Math.floor(Math.random() * 1_000_000)
              });
            }}>
            {t("pets:avatarArt_roll")}
          </button>
        </>
      )}

      {regions.fluffy !== false && (
        <label className={styles.row}>
          {region("fluffy")}

          <input
            type="checkbox"
            checked={coat.fluffy}
            onChange={event => {
              apply({
                fluffy: event.target.checked
              });
            }} />
        </label>
      )}
    </div>
  );
}
