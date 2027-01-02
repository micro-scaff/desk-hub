/** 管理桌面提醒的开关与当前消息。 */
import {
  useEffect,
  useId,
  useState
} from "react";
import type {
  JSX
} from "react";

import bridge from "../ipc/bridge";
import t from "../i18";
import type IReminderSettings from "./IReminderSettings";
import type ICard from "../reminders/domain/ICard";
import policy from "../reminders/domain/policy";
import CardContent from "../reminders/components/CardContent";
import cardStyles from "../reminders/components/reminder.module.css";
import styles from "./PetSettings.module.css";

const fields = {
  tasks: "pets:taskNotice",
  calendar: "pets:eventNotice",
  showTitle: "pets:noticeTitle",
  rest: "pets:breakNotice",
  care: "pets:careNotice"
} as const;

/**
 * 提醒开关即时保存。庭院也提供当前气泡的等价操作，支持键盘访问。
 * @param props 桌面当前状态。
 * @param props.roaming 桌面是否可见宠物。
 * @returns 提醒偏好和当前可用性。
 */
export default function ReminderSettings({
  roaming
}: { roaming: boolean }): JSX.Element {
  const api = bridge.pets.reminders;

  const ruleId = useId();

  const [
    options,
    setOptions
  ] = useState<IReminderSettings>();

  const [
    card,
    setCard
  ] = useState<ICard>();

  const [
    available,
    setAvailable
  ] = useState(true);

  const [
    error,
    setError
  ] = useState(false);

  const [
    busy,
    setBusy
  ] = useState(false);

  useEffect(() => {
    let active = true;

    void api.settings().then(initial => {
      if (!active) {
        return;
      }

      setOptions(initial.options);
      setCard(initial.card);
      setAvailable(initial.available);
    }).catch(() => {
      setError(true);
    });

    const off = api.subscribe(setCard);

    return () => {
      active = false;
      off();
    };
  }, [
    api
  ]);

  const token = card?.token;

  useEffect(() => {
    return () => {
      if (token) {
        api.hold(token, false);
      }
    };
  }, [
    api,
    token
  ]);

  async function change(next: IReminderSettings): Promise<void> {
    setBusy(true);
    setError(false);

    try {
      const result = await api.settings(next);

      setAvailable(result.available);
      setOptions(result.options);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.settings}>
      {card && (
        <div
          className={cardStyles.current}
          onFocus={() => {
            api.hold(card.token, true);
          }}
          onBlur={() => {
            api.hold(card.token, false);
          }}>
          <CardContent card={card} />
        </div>
      )}

      {options && (Object.keys(fields) as (keyof IReminderSettings)[]).map(key => {
        return (
          <label
            key={key}
            className={key === "care" ? styles.careSetting : undefined}>
            <input
              type="checkbox"
              aria-describedby={key === "care" && policy.missedFeedXp > 0 ? ruleId : undefined}
              disabled={busy}
              checked={options[key]}
              onChange={event => {
                void change({
                  ...options,
                  [key]: event.target.checked
                });
              }} />

            {t(fields[key])}
          </label>
        );
      })}

      {options && policy.missedFeedXp > 0 && (
        <p id={ruleId}>
          {t("pets:missedFeed", {
            seconds: policy.feedGraceSeconds,
            xp: policy.missedFeedXp
          })}
        </p>
      )}

      <p>
        {t("pets:breakDetail")}
      </p>

      {available ? options?.rest && !roaming && (
        <p role="status">
          {t("pets:waitingForPet")}
        </p>
      ) : (
        <p role="status">
          {t("pets:idleUnavailable")}
        </p>
      )}

      {error && (
        <p role="alert">
          {t("pets:reminderFailed")}
        </p>
      )}
    </section>
  );
}
