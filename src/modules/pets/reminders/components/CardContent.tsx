/** 按提醒类型显示内容与可用的处理操作。 */
import type {
  JSX
} from "react";

import {
  Bell,
  Coffee
} from "lucide-react";

import bridge from "../../ipc/bridge";
import t from "../../i18";
import type ICard from "../domain/ICard";
import type IDueItem from "../domain/IDueItem";
import type TDecision from "../domain/TDecision";
import CarePrompt from "./CarePrompt";
import styles from "./reminder.module.css";

function timeLabel(item: IDueItem): string {
  const date = new Date(item.at);

  const calendar = item.type === "calendar";

  const time = date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: calendar ? "Asia/Shanghai" : undefined
  });

  return calendar && date.getTimezoneOffset() !== -480 ? `${time} UTC+8` : time;
}

/**
 * 桌面与庭院共用提示内容，只有显式点击才通知主进程。
 * @param props 当前气泡。
 * @param props.card 已应用标题隐私设置的事项与可用操作。
 * @returns 可通过按钮操作的提醒内容。
 */
export default function CardContent({
  card
}: { card: ICard }): JSX.Element {
  const {
    items, mode
  } = card;

  if (mode === "care") {
    return (
      <CarePrompt
        card={card}
        choose={choose} />
    );
  }

  const tasks = items.filter(item => {
    return item.type === "tasks";
  }).length;

  const calendar = items.length - tasks;

  const agenda = mode === "agenda";

  function choose(action: TDecision): void {
    bridge.pets.reminders.decide(card.token, action);
  }

  if (mode === "accepted") {
    return (
      <strong>
        {t("pets:waitForYou")}
      </strong>
    );
  }

  const heading = [
    tasks && t("pets:taskDue", {
      value1: String(tasks)
    }),
    calendar && t("pets:eventDue", {
      value1: String(calendar)
    })
  ].filter(Boolean).join(" · ");

  return (
    <>
      <strong>
        {agenda ? (
          <Bell
            aria-hidden
            size={16} />
        ) : (
          <Coffee
            aria-hidden
            size={16} />
        )}

        {agenda ? heading : t("pets:takeBreak")}
      </strong>

      {agenda ? (
        <p>
          {timeLabel(items[0])}
          {items.length === 1 && items[0].title ? ` · ${items[0].title}` : ""}
        </p>
      ) : (
        <p>
          {t("pets:walkAway")}
        </p>
      )}

      <div className={styles.actions}>
        {tasks > 0 && (
          <button
            type="button"
            onClick={() => {
              choose("tasks");
            }}>
            {t("pets:openTasks")}
          </button>
        )}

        {calendar > 0 && (
          <button
            type="button"
            onClick={() => {
              choose("calendar");
            }}>
            {t("pets:openEvents")}
          </button>
        )}

        {!agenda && (
          <button
            type="button"
            onClick={() => {
              choose("accept");
            }}>
            {t("pets:breakNow")}
          </button>
        )}

        {card.later && (
          <button
            type="button"
            onClick={() => {
              choose("later");
            }}>
            {t("pets:remindLater")}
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
