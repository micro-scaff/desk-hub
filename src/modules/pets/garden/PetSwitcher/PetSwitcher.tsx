/** 在同一个养成页面内切换猫咪和狗狗，展示各自的桌面状态。 */
import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  IPetHome,
  TPetKind
} from "../../types";
import AvatarHost from "../../avatars/integration/AvatarHost";
import styles from "./PetSwitcher.module.css";

interface ISwitcher {
  home: IPetHome;
  kind: TPetKind;
  select: (kind: TPetKind) => void;
}

const kinds = [
  "cat",
  "dog"
] as const;

/**
 * 使用宠物头像作为切换入口，绿点表示正在桌面漫游。
 * @param props 档案与切换操作。
 * @param props.home 两只宠物的档案。
 * @param props.kind 正在查看的宠物。
 * @param props.select 切换当前宠物。
 * @returns 标明当前选择的按钮组。
 */
export default function PetSwitcher({
  home, kind, select
}: ISwitcher): JSX.Element {
  return (
    <div
      className={styles.switcher}
      role="group"
      aria-label={t("pets:choosePet")}>
      {kinds.map(id => {
        const pet = home[id];

        const title = pet.roaming ? t("pets:isRoamingTheDesktop", {
          value1: String(pet.name)
        }) : pet.name;

        return (
          <button
            key={id}
            type="button"
            title={title}
            aria-pressed={kind === id}
            data-roaming={pet.roaming}
            onClick={() => {
              select(id);
            }}>
            <span
              className={styles.avatar}
              data-kind={id}>
              <AvatarHost
                kind={id}
                selection={pet.avatar}
                stage={0}
                scene="garden"
                pose="idle"
                paused />
            </span>

            {t((id === "cat") ? "pets:cat" : "pets:dog")}
          </button>
        );
      })}
    </div>
  );
}
