/**
 * 桌宠菜单提供摸摸、奇遇、照顾、游戏及庭院入口。
 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX,
  RefObject
} from "react";

import {
  ArrowLeft,
  Gamepad2,
  HandHeart,
  Heart,
  Home,
  Sparkles
} from "lucide-react";

import bridge from "../../ipc/bridge";
import t from "../../i18";
import type {
  TPetKind
} from "../../types";
import answer from "../behavior/answer";
import snapshot from "../stage/snapshot";
import type World from "../stage/World";
import openGames from "./openGames";
import CareButtons from "./CareButtons";
import StoryButtons from "./StoryButtons";
import ui from "../../styles";
import styles from "./menu.module.css";

interface IProps {
  world: World;
  kind: TPetKind;
  menuRef: RefObject<HTMLDivElement | null>;
  point: {
    left: number;
    top: number;
    below: boolean;
  };
}

const icons = {
  petting: HandHeart,
  funGame: Gamepad2,
  funStory: Sparkles,
  funCare: Heart,
  funGarden: Home
};

const entries = Object.keys(icons) as (keyof typeof icons)[];

/**
 * 悬停期间仅在照顾到期时恢复可用操作，不依赖光标移出重进。
 * @param props 当前角色和悬停锚点。
 * @returns 当前菜单或空节点。
 */
export default function PetMenu(props: IProps): JSX.Element | null {
  const {
    kind, world, menuRef, point
  } = props;

  const player = world.players.get(kind);

  const [
    tab,
    setTab
  ] = useState<"main" | "care" | "fun">("main");

  const [
    now,
    setNow
  ] = useState(Date.now);

  const until = player?.busyUntil ?? 0;

  useEffect(() => {
    if (until <= now) {
      return;
    }

    const timer = window.setTimeout(() => {
      setNow(Date.now());
    }, Math.max(20, until - Date.now() + 10));

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    until,
    now
  ]);

  if (!player) {
    return null;
  }

  const busy = until > now;

  const main = tab === "main" || busy;

  /**
   * 进入子菜单或切换演出时再次检查实时状态，避免打断刚开始的照顾。
   * @param id 用户选择的菜单项。
   * @returns {void} 无返回值。
   */
  function choose(id: keyof typeof icons): void {
    if (id === "funGarden") {
      void bridge.pets.garden(kind);

      return;
    }

    if (!player || busy || !world.free(player) || world.blocked) {
      return;
    }

    const actor = snapshot(player, world.preference.matches);

    if (id === "petting") {
      answer(world, actor, world.point ?? actor, "rub");
    } else if (id === "funGame") {
      openGames(world, actor);
    } else {
      setTab(id === "funStory" ? "fun" : "care");
    }
  }

  return (
    <div
      className={`${ui.scope} ${styles.menu}`}
      ref={menuRef}
      data-below={point.below}
      aria-busy={busy}
      style={{
        left: point.left,
        top: point.top,
        transform: point.below ? undefined : "translateY(-100%)"
      }}
      onPointerDown={event => {
        event.preventDefault();
      }}>
      {main ? entries.map(id => {
        const Icon = icons[id];

        return (
          <button
            key={id}
            type="button"
            aria-disabled={busy && id !== "funGarden"}
            title={id === "funGarden" ? t("pets:openGarden") : undefined}
            onClick={() => {
              choose(id);
            }}>
            <Icon size={17} />
            {t(`pets:${id}`)}
          </button>
        );
      }) : (
        <>
          <button
            type="button"
            onClick={() => {
              setTab("main");
            }}>
            <ArrowLeft size={17} />
            {t("pets:funBack")}
          </button>

          {tab === "care" ? (
            <CareButtons
              world={world}
              player={player} />
          ) : (
            <StoryButtons
              world={world}
              player={player} />
          )}
        </>
      )}
    </div>
  );
}
