/** 在庭院右上角显示真实桌面漫游方式、可用名额及开关。 */
import type {
  JSX
} from "react";

import {
  Monitor
} from "lucide-react";

import t from "../../../i18";
import Select from "../../../components/Select";
import {
  petRules
} from "../../../domain";
import type IGarden from "./IGarden";
import styles from "./PetGarden.module.css";

/**
 * 试看时仅保留桌面显示开关，避免把临时动作和真实漫游方式混淆。
 * @param props 档案、漫游更新方法与是否正在查看模型。
 * @returns 可用的设置控件及桌面名额提示。
 */
export default function RoamingControls(props: IGarden & {previewing: boolean}): JSX.Element {
  const {
    pet, busy, desktopFull, changeMode, toggle, previewing
  } = props;

  const limited = desktopFull && !pet.roaming;

  const hint = limited ? t("pets:desktopFull", {
    limit: petRules.maxDesktopPets
  }) : t(pet.roaming ? "pets:sendHome" : "pets:letRoamTheDesktop", {
    value1: pet.name
  });

  return (
    <div className={styles.controls}>
      {!previewing && (
        <Select
          className={styles.mode}
          label={t("pets:roamingMode")}
          disabled={busy}
          value={pet.roamingMode ?? "quiet"}
          options={[
            "quiet",
            "active",
            "fixed"
          ].map(value => {
            return {
              value,
              label: t(`pets:${value}Mode`)
            };
          })}
          onChange={value => {
            changeMode(value as NonNullable<IGarden["pet"]["roamingMode"]>);
          }} />
      )}

      <button
        type="button"
        className={styles.roam}
        role="switch"
        aria-label={t("pets:desktopRoaming", {
          value1: String(pet.name)
        })}
        title={hint}
        aria-description={limited ? hint : undefined}
        aria-checked={pet.roaming}
        disabled={busy || limited}
        onClick={toggle}>
        <Monitor size={16} />
        {t("pets:desktopRoaming2")}
        <span />
      </button>

      {limited && !previewing && (
        <small
          role="status"
          className={styles.limit}>
          {hint}
        </small>
      )}
    </div>
  );
}
