/**
 * 在桌面宠物附近启动短局游戏，所有动作和计时随面板卸载结束。
 */
import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ArrowLeft,
  Gamepad2,
  X
} from "lucide-react";

import t from "../../i18";
import {
  games
} from "../memory";
import type {
  TGame
} from "../memory";
import type IGameHub from "./IGameHub";
import type IRound from "./IRound";
import gameField from "./gameField";
import gameIcons from "./gameIcons";
import PlayBall from "./PlayBall";
import Choose from "./Choose";
import PopBubbles from "./PopBubbles";
import CopyPath from "./CopyPath";
import Tug from "./Tug";
import styles from "./games.module.css";

/**
 * 为本次游戏冻结起点，切换时卸载旧游戏，完成时只记录一次游戏偏好。
 * @param props 参与角色、宠物锚点与桌面控制器。
 * @returns 七种游戏的入口或正在运行的单局。
 */
export default function GameHub(props: IGameHub): JSX.Element {
  const {
    anchor, finish, initial
  } = props;

  const [
    game,
    setGame
  ] = useState<TGame | undefined>(initial);

  const [
    result,
    setResult
  ] = useState("");

  const [
    field
  ] = useState(() => {
    return gameField(anchor.getBoundingClientRect(), window.innerWidth, window.innerHeight);
  });

  const Icon = game ? gameIcons[game] : Gamepad2;

  useEffect(() => {

    /**
     * 透明桌面换屏或超时时收起所有玩具，不补记未完成的回合。
     * @returns {void} 无返回值。
     */
    const close = (): void => {
      finish(result ? game : undefined);
    };

    const timer = window.setTimeout(close, result ? 1550 : 25_000);

    window.addEventListener("resize", close);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", close);
    };
  }, [
    result,
    finish,
    game
  ]);

  const round: IRound = {
    ...props,
    field,
    complete: setResult
  };

  return (
    <section
      className={styles.hub}
      data-pet-game={game ?? "menu"}
      style={game ? field.panel : field.menu}
      aria-label={t("pets:gameHub_title")}>
      <header>
        {game && !result && (
          <button
            type="button"
            aria-label={t("pets:gameHub_title")}
            onClick={() => {
              setGame(undefined);
            }}>
            <ArrowLeft size={17} />
          </button>
        )}

        <Icon size={18} />

        <strong>
          {t(`pets:gameHub_${game ?? "title"}`)}
        </strong>

        <button
          type="button"
          aria-label={t("pets:gameHub_close")}
          onClick={() => {
            finish(result ? game : undefined);
          }}>
          <X size={17} />
        </button>
      </header>

      {!game && (
        <div className={styles.choices}>
          {games.map(id => {
            const Toy = gameIcons[id];

            return (
              <button
                type="button"
                key={id}
                onClick={() => {
                  setGame(id);
                }}>
                <Toy size={17} />
                {t(`pets:gameHub_${id}`)}
              </button>
            );
          })}
        </div>
      )}

      {result ? (
        <p role="status">
          {result}
        </p>
      ) : (
        <>
          {(game === "fetch" || game === "feather") && (
            <PlayBall
              round={round}
              feather={game === "feather"} />
          )}

          {(game === "guess" || game === "pinecone") && (
            <Choose
              round={round}
              pinecone={game === "pinecone"} />
          )}

          {game === "bubbles" && <PopBubbles round={round} />}
          {game === "mimic" && <CopyPath round={round} />}
          {game === "tug" && <Tug round={round} />}
        </>
      )}
    </section>
  );
}
