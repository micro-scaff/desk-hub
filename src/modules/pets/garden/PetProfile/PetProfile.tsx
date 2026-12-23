/** 显示宠物名字、陪伴时间和成长阶段，支持就地修改名字。 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Check,
  PawPrint,
  Pencil,
  X
} from "lucide-react";

import t from "@/i18";

import type {
  IPet,
  IPetUsage
} from "../../types";
import {
  localDate,
  petRules,
  usageProgress,
  validName
} from "../../domain";
import styles from "./PetProfile.module.css";

interface IProfile {
  pet: IPet;
  usage: IPetUsage;
  now: number;
  busy: boolean;
  rename: (name: string) => Promise<boolean>;
}

/**
 * 名字以档案为准，保存失败时保留输入，便于重试。
 * @param props 宠物信息与改名操作。
 * @param props.pet 当前宠物。
 * @param props.usage 当日使用及累计达标日期。
 * @param props.now 当前时间戳，单位为毫秒。
 * @param props.busy 正在保存时禁用重复操作。
 * @param props.rename 提交名字，成功时返回真。
 * @returns 名字和成长进度区域。
 */
export default function PetProfile({
  pet, usage, now, busy, rename
}: IProfile): JSX.Element {
  const [
    draft,
    setDraft
  ] = useState<string>();

  const invalid = draft !== undefined && !validName(draft.trim());

  const days = Math.max(1, (Date.parse(localDate(now)) - Date.parse(localDate(pet.createdAt))) / 86_400_000 + 1);

  const {
    label, count, hours, hint
  } = usageProgress(pet, usage, now);

  const target = petRules.usage.minDailyUses;

  return (
    <div className={styles.profile}>
      <div>
        {draft === undefined ? (
          <div className={styles.title}>
            <h2 title={pet.name}>
              {pet.name}
            </h2>

            <button
              type="button"
              title={t("pets:rename")}
              aria-label={t("pets:rename")}
              onClick={() => {
                setDraft(pet.name);
              }}>
              <Pencil size={15} />
            </button>

            <span>
              <PawPrint size={13} />
              {label}
            </span>

            <small>
              {t("pets:dayTogether", {
                value1: String(days)
              })}
            </small>
          </div>
        ) : (
          <form onSubmit={event => {
            event.preventDefault();

            if (invalid || busy) {
              return;
            }

            void rename(draft).then(saved => {
              if (saved) {
                setDraft(undefined);
              }
            });
          }}>
            <input
              type="text"
              aria-label={t("pets:petName")}
              aria-invalid={invalid}
              placeholder={t("pets:enter1To10Characters")}
              autoFocus
              value={draft}
              disabled={busy}
              onKeyDown={event => {
                if (event.key === "Escape" && !event.nativeEvent.isComposing) {
                  setDraft(undefined);
                }
              }}
              onChange={event => {
                setDraft(event.target.value);
              }} />

            <button
              type="submit"
              aria-label={t("pets:saveName")}
              disabled={busy || invalid}>
              <Check size={18} />
            </button>

            <button
              type="button"
              aria-label={t("pets:cancelRename")}
              disabled={busy}
              onClick={() => {
                setDraft(undefined);
              }}>
              <X size={18} />
            </button>
          </form>
        )}

        {invalid && (
          <p role="status">
            {t("pets:enterANameWith1To10Characters")}
          </p>
        )}

        <p>
          {t(count === target ? "pets:dailyReached" : "pets:dailyCount", {
            value1: count,
            target
          })}

          {" · "}

          {t("pets:creditedHours", {
            hours
          })}
        </p>
      </div>

      <div className={styles.growth}>
        <div className={styles.meters}>
          <label>
            {t("pets:growth")}

            <span>
              {`${pet.xp} / ${petRules.adult}`}
            </span>

            <progress
              value={pet.xp}
              max={petRules.adult} />
          </label>

          <label>
            {t("pets:qualifiedDays")}

            <span>
              {`${usage.days.length} / ${petRules.activeDays}`}
            </span>

            <progress
              value={Math.min(usage.days.length, petRules.activeDays)}
              max={petRules.activeDays} />
          </label>
        </div>

        <p role="status">
          {hint}
        </p>
      </div>
    </div>
  );
}
