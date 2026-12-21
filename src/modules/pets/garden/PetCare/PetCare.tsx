/** 将饱腹度、心情与精力分别配对相应的照顾操作。 */
import type {
  JSX
} from "react";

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
    label: "饱腹度",
    action: "feed",
    title: "喂食"
  },
  {
    key: "mood",
    label: "心情",
    action: "play",
    title: "玩耍"
  },
  {
    key: "energy",
    label: "精力",
    action: "rest",
    title: "休息"
  }
] as const;

interface IProps {
  pet: IPet;
  busy: boolean;
  care: (action: TCareAction) => void;
}

/**
 * 状态随时间和互动更新，条件不足时在按钮内显示原因。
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
              aria-label={title}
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
