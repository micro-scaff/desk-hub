/** 在同一个养成页面内切换猫咪和狗狗，展示各自的桌面状态。 */
import type {
  JSX
} from "react";

import type {
  IPetHome,
  TPetKind
} from "../../types";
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
      aria-label="选择宠物">
      {kinds.map(id => {
        const pet = home[id];

        const title = pet.roaming ? `${pet.name}正在桌面漫游` : pet.name;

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
            <span data-kind={id} />
            {id === "cat" ? "猫咪" : "狗狗"}
          </button>
        );
      })}
    </div>
  );
}
