/**
 * 手动发起奇遇，固定位置和减少动态偏好下只展示可以原地完成的玩法。
 */
import type {
  JSX
} from "react";

import {
  Gift,
  MousePointer2,
  ScanEye,
  Snowflake
} from "lucide-react";

import t from "../../i18";
import playChase from "../behavior/playChase";
import type IPlayer from "../stage/IPlayer";
import snapshot from "../stage/snapshot";
import type World from "../stage/World";
import offer from "./offer";
import Panel from "./Panel";

interface IProps {
  world: World;
  player: IPlayer;
}

const icons = {
  statue: Snowflake,
  shadow: MousePointer2,
  hide: ScanEye,
  gift: Gift
};

/**
 * 从用户点选时的位置开始追逐或取回一份礼物。
 * @param props 主角与当前工作区。
 * @returns 本只宠物能参与的奇遇按钮。
 */
export default function StoryButtons(props: IProps): JSX.Element {
  const {
    player, world
  } = props;

  const fixed = player.pet.roamingMode === "fixed" || world.preference.matches;

  /**
   * 从菜单交接到场景时重新读取角色位置，不抢占提醒。
   * @param action 选中的奇遇。
   * @returns {void} 无返回值。
   */
  function start(action: keyof typeof icons): void {
    if (!world.free(player) || world.blocked) {
      return;
    }

    const actor = snapshot(player, world.preference.matches);

    if (action === "gift") {
      offer(world, actor, true);

      return;
    }

    const scene = world.begin();

    playChase(scene, actor, action, world.point ?? actor);
    scene.display(<Panel
      key="help"
      actor={actor}>
      {t(`pets:storyHint_${action}`)}
    </Panel>);
    scene.after(2400, () => {
      scene.display(null);
    });
  }

  return (
    <>
      {([
        "statue",
        "shadow",
        "hide",
        "gift"
      ] as const).map(action => {
        if (fixed && (action === "shadow" || action === "hide")) {
          return null;
        }

        const Icon = icons[action];

        return (
          <button
            key={action}
            type="button"
            onClick={() => {
              start(action);
            }}>
            <Icon size={17} />
            {t(`pets:story_${action}`)}
          </button>
        );
      })}
    </>
  );
}
