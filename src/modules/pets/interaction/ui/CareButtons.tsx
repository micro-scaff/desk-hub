/**
 * 在悬停菜单内使用与庭院相同的养成限制和异步照顾入口。
 */
import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Carrot,
  Moon,
  Volleyball
} from "lucide-react";

import bridge from "../../ipc/bridge";
import t from "../../i18";
import {
  careLimits,
  settlePet
} from "../../domain";
import type {
  TCareAction
} from "../../types";
import type IPlayer from "../stage/IPlayer";
import type World from "../stage/World";

interface IProps {
  world: World;
  player: IPlayer;
}

const icons = {
  feed: Carrot,
  play: Volleyball,
  rest: Moon
};

/**
 * 只有主进程接受照顾并广播新状态后，桌面角色才开始相应动作。
 * @param props 当前角色及桌面状态。
 * @returns 照顾入口和必要的失败原因。
 */
export default function CareButtons(props: IProps): JSX.Element {
  const {
    player, world
  } = props;

  const [
    message,
    setMessage
  ] = useState("");

  const [
    saving,
    setSaving
  ] = useState(false);

  /**
   * 提交一次照顾操作，等待本地写入期间拒绝重复点击。
   * @param action 用户选择的照顾动作。
   * @returns 本次尝试处理完毕的任务。
   */
  async function care(action: TCareAction): Promise<void> {
    if (saving || !world.free(player) || world.blocked) {
      return;
    }

    const reason = careLimits(settlePet(player.pet, Date.now()), action);

    if (reason) {
      setMessage(reason);

      return;
    }

    setMessage("");
    setSaving(true);

    try {
      await bridge.pets.interaction.care(player.kind, action);
    } catch {
      setMessage(t("pets:careUnavailable"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {([
        "feed",
        "play",
        "rest"
      ] as const).map(action => {
        const Icon = icons[action];

        return (
          <button
            key={action}
            type="button"
            aria-disabled={saving}
            onClick={() => {
              void care(action);
            }}>
            <Icon size={17} />
            {t(`pets:${action}`)}
          </button>
        );
      })}

      {message && (
        <span role="status">
          {message}
        </span>
      )}
    </>
  );
}
