/** 在庭院中展示当前宠物、临时原画、互动反馈及桌面漫游开关。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Heart,
  Monitor
} from "lucide-react";

import t from "@/i18";
import {
  Select
} from "@/shared/components";

import type {
  IPet,
  TPetKind
} from "../../types";
import AvatarHost from "../../integration/AvatarHost";
import {
  petRules
} from "../../domain";
import useReaction from "../hooks/useReaction";
import usePetting from "../hooks/usePetting";
import CatPreview from "./CatPreview";
import type ICatPreview from "./ICatPreview";
import styles from "./PetGarden.module.css";

interface IGarden {
  kind: TPetKind;
  pet: IPet;
  busy: boolean;
  desktopFull: boolean;
  stage: 0 | 1 | 2;
  active: boolean;
  changeMode: (mode: NonNullable<IPet["roamingMode"]>) => void;
  toggle: () => void;
  stageLabel: string;
}

/**
 * 轻触宠物会显示爱心，试看年龄与真实成长和照顾反馈分开维护。
 * @param props 当前庭院与互动信息。
 * @param props.kind 选中的宠物。
 * @param props.pet 包含名字、成长值和漫游状态的档案。
 * @param props.stage 当前成长阶段。
 * @param props.active 是否正在浏览庭院。
 * @param props.busy 是否有操作正在保存。
 * @param props.desktopFull 桌面名额是否已用完。
 * @param props.changeMode 保存当前宠物的漫游方式。
 * @param props.toggle 切换当前宠物的桌面显示。
 * @param props.stageLabel 获得成长反馈时使用的阶段名称。
 * @returns 庭院和桌面开关。
 */
export default function PetGarden({
  kind, pet, busy, desktopFull, stage, active, toggle, changeMode, stageLabel
}: IGarden): JSX.Element {
  const reaction = useReaction(kind, stageLabel);

  const [
    preview,
    setPreview
  ] = useState<ICatPreview>();

  const age = preview?.stage ?? stage;

  const size = petRules.desktopSize(age, pet.desktopScale);

  const limited = desktopFull && !pet.roaming;

  const hint = limited ? t("pets:desktopFull", {
    limit: petRules.maxDesktopPets
  }) : t(pet.roaming ? "pets:sendHome" : "pets:letRoamTheDesktop", {
    value1: pet.name
  });

  const [
    error,
    setError
  ] = useState("");

  const [
    touch,
    petting
  ] = usePetting();

  return (
    <div className={styles.garden}>
      {kind === "cat" && (
        <CatPreview
          preview={preview}
          stage={age}
          sync={active && pet.roaming}
          size={size}
          change={setPreview} />
      )}

      <div className={styles.controls}>
        {preview ? (
          <span className={styles.roam}>
            {t("pets:stillPreview")}
          </span>
        ) : (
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
              changeMode(value as NonNullable<IPet["roamingMode"]>);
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

        {limited && (
          <small
            role="status"
            className={styles.limit}>
            {hint}
          </small>
        )}
      </div>

      <button
        className={styles.pet}
        type="button"
        aria-label={t("pets:pet", {
          value1: String(pet.name)
        })}
        data-stage={age}
        style={preview?.actual ? {
          width: size
        } : undefined}
        onClick={petting}>
        <AvatarHost
          scene="garden"
          paused={!active}
          onError={setError}
          onReady={() => {
            setError("");
          }}
          selection={pet.avatar}
          kind={kind}
          illustrated={Boolean(preview)}
          stage={age}
          petting={touch > 0}
          pose={reaction?.pose ?? (touch ? "pet" : "idle")} />

        {touch > 0 && (
          <span
            className={styles.hearts}
            key={touch}>
            <Heart />
            <Heart />
            <Heart />
          </span>
        )}
      </button>

      <span
        className={styles.bubble}
        role="status">
        {reaction?.message ?? error}
      </span>
    </div>
  );
}
