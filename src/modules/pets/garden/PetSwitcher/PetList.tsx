import type {
  JSX
} from "react";

import {
  Check,
  Monitor
} from "lucide-react";

import t from "@/i18";
import kinds from "@/modules/pets/species/kinds";

import catalog from "../../species/catalog";
import type {
  IPetHome,
  TPetKind
} from "../../types";
import {
  getGrowth
} from "../../domain";
import AvatarHost from "../../integration/AvatarHost";
import styles from "./PetList.module.css";

function navigate(event: React.KeyboardEvent<HTMLDivElement>): void {
  const grid = event.currentTarget;

  const entries = [
    ...grid.querySelectorAll("button")
  ];

  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;

  const index = entries.indexOf(document.activeElement as HTMLButtonElement);

  const positions: Record<string, number> = {
    Home: 0,
    End: entries.length - 1,
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index - columns,
    ArrowDown: index + columns
  };

  if (index !== -1 && Object.hasOwn(positions, event.key)) {
    event.preventDefault();
    entries[positions[event.key]]?.focus();
  }
}

interface IProps {
  home: IPetHome;
  kind: TPetKind;
  busy: boolean;
  choose: (id: TPetKind) => void;
  meet: (id: TPetKind) => void;
}

/**
 * 列出当前物种、已领养宠物的实际形象和可供认识的新伙伴。
 * @param props 宠物档案、当前选择与切换入口。
 * @param props.home 已领养的宠物档案。
 * @param props.kind 当前物种。
 * @param props.busy 是否正在更新档案。
 * @param props.choose 切换已领养宠物。
 * @param props.meet 预览未领养宠物。
 * @returns 宠物图鉴的静态缩略图列表。
 */
export default function PetList({
  home, kind, busy, choose, meet
}: IProps): JSX.Element {
  return (
    <div
      data-collection=""
      className={styles.grid}
      onKeyDown={navigate}>
      {kinds.map(id => {
        const pet = home[id];

        const label = t(`pets:${id}`);

        return (
          <button
            type="button"
            key={id}
            disabled={busy}
            data-kind={id}
            data-theme={catalog[id].theme}
            className={styles.card}
            aria-pressed={kind === id}
            onClick={() => {
              if (pet) {
                choose(id);
              } else {
                meet(id);
              }
            }}>
            <span className={styles.picture}>
              <AvatarHost
                kind={id}
                selection={pet?.avatar}
                stage={0}
                scene="garden"
                pose="idle"
                image="preview" />
            </span>

            {kind === id && (
              <Check
                className={styles.check}
                size={21} />
            )}

            {pet?.roaming && (
              <span
                className={styles.roaming}
                title={t("pets:isRoamingTheDesktop", {
                  value1: pet.name
                })}>
                <Monitor
                  size={14}
                  aria-label={t("pets:desktopRoaming2")} />
              </span>
            )}

            <strong>
              {pet?.name ?? label}
            </strong>

            {pet ? (
              <small>
                {`${label} · ${getGrowth(pet, home.usage).label}`}
              </small>
            ) : (
              <small className={styles.invite}>
                {t("pets:meetPet")}
              </small>
            )}
          </button>
        );
      })}
    </div>
  );
}
