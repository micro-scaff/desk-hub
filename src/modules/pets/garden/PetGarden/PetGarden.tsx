/** 在庭院中展示当前宠物、互动反馈及独立的桌面漫游开关。 */
import {
  useEffect,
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

import type {
  IPet,
  IPetReaction,
  TPetKind
} from "../../types";
import {
  getGrowth
} from "../../domain";
import PetActor from "../../animation/PetActor/PetActor";
import styles from "./PetGarden.module.css";

interface IGarden {
  kind: TPetKind;
  pet: IPet;
  busy: boolean;
  toggle: () => void;
  reaction?: IPetReaction;
}

/**
 * 轻触宠物会显示爱心，照顾动作由档案写入成功后触发。
 * @param props 当前庭院与互动信息。
 * @param props.kind 选中的猫咪或狗狗。
 * @param props.pet 包含名字、成长值和漫游状态的档案。
 * @param props.busy 是否有操作正在保存。
 * @param props.toggle 切换当前宠物的桌面显示。
 * @param props.reaction 当前照顾动作与提示。
 * @returns 庭院和桌面开关。
 */
export default function PetGarden({
  kind, pet, busy, toggle, reaction
}: IGarden): JSX.Element {
  const {
    stage
  } = getGrowth(pet.xp);

  const [
    touch,
    setTouch
  ] = useState(0);

  useEffect(() => {
    if (touch === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setTouch(0);
    }, 1250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    touch
  ]);

  return (
    <div className={styles.garden}>
      <button
        type="button"
        className={styles.roam}
        role="switch"
        aria-label={t("pets:desktopRoaming", {
          value1: String(pet.name)
        })}
        title={t((pet.roaming) ? "pets:sendHome" : "pets:letRoamTheDesktop", {
          value1: String(pet.name)
        })}
        aria-checked={pet.roaming}
        disabled={busy}
        onClick={toggle}>
        <Monitor size={16} />
        {t("pets:desktopRoaming2")}
        <span />
      </button>

      <button
        className={styles.pet}
        type="button"
        aria-label={t("pets:pet", {
          value1: String(pet.name)
        })}
        data-stage={stage}
        onClick={() => {
          setTouch(value => {
            return value + 1;
          });
        }}>
        <PetActor
          kind={kind}
          stage={stage}
          pose={reaction?.pose ?? "idle"} />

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
        {reaction?.message}
      </span>
    </div>
  );
}
