/** 为当前宠物设置桌面显示尺寸。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import bridge from "../ipc/bridge";
import t from "../i18";
import Select from "../components/Select";
import petRules from "../config/petRules";
import type {
  IPet,
  TPetKind
} from "../types";
import styles from "./DesktopSize.module.css";

/**
 * 保存当前宠物的桌面显示比例，提交失败时保留已保存的选项。
 * @param props 当前宠物身份及档案。
 * @param props.kind 要调整的宠物身份。
 * @param props.pet 当前已保存的宠物档案。
 * @returns 大小选择和保存结果。
 */
export default function DesktopSize({
  kind, pet
}:{kind: TPetKind;
pet: IPet;}):JSX.Element {
  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    error,
    setError
  ] = useState(false);

  return (
    <div className={styles.size}>
      <label>
        {t("pets:desktopSize", {
          name: pet.name
        })}

        <Select
          label={t("pets:desktopSize", {
            name: pet.name
          })}
          value={pet.desktopScale ?? petRules.defaultDesktopScale}
          disabled={busy}
          options={[
            50,
            75,
            100,
            125,
            150,
            180
          ].map(value => {
            return {
              value,
              label: value === petRules.defaultDesktopScale ? t("pets:defaultSize", {
                value
              }) : `${value}%`
            };
          })}
          onChange={value => {
            setBusy(true);
            setError(false);
            void bridge.pets.scale(kind, Number(value)).catch(() => {
              setError(true);
            }).finally(() => {
              setBusy(false);
            });
          }} />
      </label>

      {error && (
        <small role="alert">
          {t("pets:sizeFailed")}
        </small>
      )}
    </div>
  );
}
