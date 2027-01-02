/**
 * 桌面宠物养成页，切换宠物后独立保留各自的名字、成长值和漫游开关。
 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import t from "./i18";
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
  TPetKind
} from "./types";
import {
  desktopRoster,
  getGrowth
} from "./domain";
import GardenTools from "./garden/components/GardenTools";
import ui from "./styles";
import styles from "./pets.module.css";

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
    selected,
    setSelected
  ] = useState<TPetKind>("cat");

  const [
    catalog,
    setCatalog
  ] = useState(false);

  const kind = home?.[selected] === undefined ? "cat" : selected;

  const pet = home?.[kind];

  const growth = home && pet && getGrowth(pet, home.usage);

  return (
    <section className={`${ui.scope} ${styles.page}`}>
      <header className={styles.header}>
        <h1>
          {t("pets:desktopPets")}
        </h1>

        {home && (
          <GardenTools
            home={home}
            kind={kind}
            active={active}
            busy={busy}
            select={setSelected}
            interact={action => {
              void update(kind, action);
            }} />
        )}

        {home && (
          <PetSwitcher
            open={active && catalog}
            setOpen={setCatalog}
            home={home}
            busy={busy}
            error={error}
            adopt={async id => {
              const saved = await update(id, "adopt");

              return saved?.[id] !== undefined;
            }}
            kind={kind}
            select={setSelected} />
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
              className={ui.button}
              onClick={retry}>
              {t("pets:retry")}
            </button>
          )}
        </div>
      )}

      {pet && home && growth ? (
        <>
          <PetGarden
            key={kind}
            active={active && !catalog}
            stage={growth.stage}
            pet={pet}
            desktopFull={desktopRoster(home).full}
            kind={kind}
            busy={busy}
            stageLabel={growth.label}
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
            usage={home.usage}
            busy={busy}
            rename={async name => {
              return Boolean(await update(kind, "rename", name));
            }} />

          <PetCare
            pet={pet}
            busy={busy}
            care={action => {
              void update(kind, action);
            }} />
        </>
      ) : (!error && (
        <p role="status">
          {t("pets:loadingPetProfile")}
        </p>
      ))}
    </section>
  );
}
