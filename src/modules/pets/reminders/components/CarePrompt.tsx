/** 在桌面提醒中展示当前宠物的照顾请求与操作。 */
import type {
  JSX
} from "react";

import {
  Moon,
  PawPrint,
  Utensils
} from "lucide-react";

import t from "../../i18";
import type ICard from "../domain/ICard";
import policy from "../domain/policy";
import styles from "./reminder.module.css";

interface IProps {
  card: ICard;
  choose: (action: "care" | "dismiss") => void;
}

const prompts = {
  feed: {
    icon: Utensils,
    title: "pets:hungryPrompt",
    action: "pets:feed"
  },
  play: {
    icon: PawPrint,
    title: "pets:playPrompt",
    action: "pets:play"
  },
  rest: {
    icon: Moon,
    title: "pets:sleepPrompt",
    action: "pets:letSleep"
  }
};

/**
 * 每次仅提供一种当前可执行的照顾操作，不展示宠物状态数值。
 * @param props 本次照顾邀请与操作入口。
 * @param props.card 宠物身份、昵称及需要的照顾。
 * @param props.choose 用户明确选择后才提交操作。
 * @returns 桌面与庭院共用的简短邀请或失败提示。
 */
export default function CarePrompt({
  card, choose
}: IProps): JSX.Element {
  const name = card.name || t(`pets:${card.kind}`);

  const prompt = card.care ? prompts[card.care] : undefined;

  const Icon = prompt?.icon ?? PawPrint;

  return (
    <>
      <strong className={styles.request}>
        <Icon
          aria-hidden
          size={17} />

        {prompt ? t(prompt.title, {
          name
        }) : t("pets:careUnavailable")}
      </strong>

      {card.care === "feed" && policy.missedFeedXp > 0 && (
        <span className={styles.feedHint}>
          {t("pets:missedFeed", {
            seconds: policy.feedGraceSeconds,
            xp: policy.missedFeedXp
          })}
        </span>
      )}

      <div className={styles.actions}>
        {prompt && (
          <button
            type="button"
            onClick={() => {
              choose("care");
            }}>
            {t(prompt.action)}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            choose("dismiss");
          }}>
          {t("pets:closeReminder")}
        </button>
      </div>
    </>
  );
}
