/** 将饱腹度、心情与精力分别配对相应的照顾操作。 */
import type {
  JSX
} from "react";

import t from "@/i18";

import type {
  IPet,
  TCareAction
} from "../../types";
import {
  careLimits
} from "../../domain";
import styles from "./PetCare.module.css";

const options = [
  {
    key: "fullness",
    label: t("pets:fullness"),
    action: "feed",
    title: t("pets:feed")
  },
  {
    key: "mood",
    label: t("pets:mood"),
    action: "play",
    title: t("pets:play")
  },
  {
    key: "energy",
    label: t("pets:energy"),
    action: "rest",
    title: t("pets:rest")
  }
] as const;

interface IProps {
  pet: IPet;
  busy: boolean;
  care: (action: TCareAction) => void;
}

/**
 * 状态和操作并排显示，条件不足时在对应进度条下说明原因。
 * @param props 选中的宠物档案及操作入口。
 * @param props.pet 当前宠物。
 * @param props.busy 是否有待完成的操作。
 * @param props.care 提交照顾动作。
 * @returns 三项状态和互动按钮。
 */
export default function PetCare({
  pet, busy, care
}: IProps): JSX.Element {
  return (
    <div className={styles.cards}>
      {options.map(({
        key, label, action, title
      }) => {
        const reason = careLimits(pet, action);

        return (
          <div
            key={key}
            className={styles.card}
            data-blocked={Boolean(reason)}
            data-action={action}>
            <span
              aria-hidden="true"
              className={styles.picture} />

            <div className={styles.meter}>
              <span>
                {label}
              </span>

              <strong>
                {`${pet[key]}%`}
              </strong>

              <progress
                value={pet[key]}
                max={100}
                aria-label={label} />
            </div>

            <button
              type="button"
              disabled={busy || Boolean(reason)}
              title={reason || title}
              aria-label={reason ? `${title}，${reason}` : title}
              onClick={() => {
                care(action);
              }}>
              {reason || title}
            </button>
          </div>
        );
      })}
    </div>
  );
}
