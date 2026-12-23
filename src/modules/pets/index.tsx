/** 桌面宠物养成页，切换宠物后独立保留各自的名字、成长值和漫游开关。 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "@/i18";

import {
  PetCare,
  PetGarden,
  PetProfile,
  PetSwitcher
} from "./garden";
import {
  usePetHome
} from "./garden/hooks";
import type {
  IPetReaction,
  TCareAction,
  TPetKind
} from "./types";
import {
  getGrowth
} from "./domain";
import styles from "./pets.module.css";

const responses = {
  feed: "好香呀！",
  play: "再来一次！",
  rest: "眯一会儿…"
};

/**
 * 管理本次打开的宠物选择和短暂的互动反馈。
 * @param props 工具页面选项。
 * @param props.active 当前是否在前台查看宠物。
 * @returns 养成页面，读取失败时显示重试入口。
 */
export default function Pets({
  active
}: { active: boolean }): JSX.Element {
  const {
    home, now, busy, error, retry, update
  } = usePetHome(active);

  const [
    kind,
    setKind
  ] = useState<TPetKind>("cat");

  const [
    reaction,
    setReaction
  ] = useState<IPetReaction>();

  useEffect(() => {
    if (!reaction) {
      return;
    }

    const timer = window.setTimeout(() => {
      setReaction(undefined);
    }, 2000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    reaction
  ]);

  const pet = home?.[kind];

  /**
   * 成功保存后展示获得的成长值和阶段变化，避免在失败时提前播放奖励。
   * @param action 选择的互动。
   * @returns {Promise<void>} 完成反馈更新。
   */
  async function care(action: TCareAction): Promise<void> {
    if (!pet) {
      return;
    }

    const result = await update(kind, action);

    if (!result) {
      return;
    }

    const gain = result[kind].xp - pet.xp;

    const next = getGrowth(result[kind].xp);

    const advanced = next.stage > getGrowth(pet.xp).stage;

    const reward = gain ? ` 成长值 +${gain}` : "";

    setReaction({
      kind,
      pose: action,
      message: advanced ? t("pets:grownUpReached", {
        value1: String(next.label)
      }) : responses[action] + reward
    });
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <h1>
          {t("pets:desktopPets")}
        </h1>

        {home && (
          <PetSwitcher
            home={home}
            kind={kind}
            select={setKind} />
        )}
      </header>

      {error && (
        <div
          role="alert"
          className={styles.error}>
          {error}

          {!home && (
            <button
              type="button"
              className="btn"
              onClick={retry}>
              {t("pets:retry")}
            </button>
          )}
        </div>
      )}

      {pet ? (
        <>
          <PetGarden
            key={kind}
            pet={pet}
            kind={kind}
            busy={busy}
            reaction={reaction?.kind === kind ? reaction : undefined}
            changeMode={mode => {
              void update(kind, mode);
            }}
            toggle={() => {
              void update(kind, "toggle");
            }} />

          <PetProfile
            key={`profile-${kind}`}
            pet={pet}
            now={now}
            busy={busy}
            rename={async name => {
              return Boolean(await update(kind, "rename", name));
            }} />

          <PetCare
            pet={pet}
            busy={busy}
            care={care} />
        </>
      ) : (!error && (
        <p role="status">
          {t("pets:loadingPetProfile")}
        </p>
      ))}
    </section>
  );
}
