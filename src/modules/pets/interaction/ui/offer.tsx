/** 宠物主动邀请和送礼共用点击、忽略和取消规则。 */
import {
  Gamepad2,
  Heart,
  X
} from "lucide-react";

import bridge from "../../ipc/bridge";
import t from "../../i18";
import type IActor from "../stage/IActor";
import type World from "../stage/World";
import {
  games,
  gifts,
  favorite
} from "../memory";
import GiftIcon from "../memory/GiftIcon";
import prepareOffer from "./prepareOffer";
import Panel from "./Panel";
import openGames from "./openGames";

/**
 * 礼物需明确点击才收藏，过期或拒绝不会更改状态。
 * @param world 当前桌面。
 * @param actor 主角。
 * @param present 是否为赠礼，其他情况为邀请。
 * @returns {void} 无返回值。
 */
export default function offer(world: World, actor: IActor, present: boolean): void {
  const {
    kind, size
  } = actor;

  const player = world.players.get(kind);

  if (!player || world.blocked || !world.free(player)) {
    return;
  }

  const scene = world.begin();

  scene.exclusive = true;
  const best = favorite(player.pet.memory?.games);

  const game = best && Math.random() < .72 ? best : games[Math.floor(Math.random() * games.length)];

  const gift = gifts[kind][Math.random() < .5 ? 0 : 1];

  const {
    delay, target, spot
  } = prepareOffer(world, scene, actor, present);

  scene.keep(delay + 8600);
  let pending = false;

  /**
   * 只响应发起者和本次操作，存储失败时不显示收藏成功。
   * @returns {void} 无返回值。
   */
  function accept(): void {
    if (pending || world.scene !== scene || world.blocked) {
      return;
    }

    pending = true;
    scene.tap = undefined;

    if (!present) {
      openGames(world, actor, game);

      return;
    }

    scene.display(null);
    void bridge.pets.interaction.remember(kind, {
      type: "gift",
      gift
    }).then(() => {
      if (world.scene !== scene) {
        return;
      }

      scene.display(<Panel
        key="saved"
        actor={spot}>
        <GiftIcon gift={gift} />
        {t("pets:giftSaved")}
      </Panel>);
      scene.act(actor, 0, 1200, {
        ...target,
        pose: "pet",
        effect: "bounce"
      });
      scene.prop(Heart, 0, 1050, spot, {
        x: spot.x,
        y: spot.y - size * .54
      }, "#d44f7c", 22);
    }).catch(() => {
      scene.display(<Panel
        key="failed"
        actor={spot}>
        {t("pets:giftFailed")}
      </Panel>);
    }).finally(() => {
      scene.after(1400, () => {
        scene.stop();
      });
    });
  }

  scene.after(delay, () => {
    scene.act(actor, 0, 1200, {
      ...target,
      gesture: "reach"
    });

    scene.tap = clicked => {
      if (clicked !== kind) {
        return false;
      }

      accept();

      return true;
    };

    scene.display(<Panel
      key="offer"
      actor={spot}>
      {present ? <GiftIcon gift={gift} /> : <Gamepad2 size={22} />}

      <span>
        {t(`pets:${present ? `gift_${gift}` : `gameHub_${game}`}`)}
      </span>

      <button
        type="button"
        onClick={accept}>
        {t(present ? "pets:receiveGift" : "pets:joinGame")}
      </button>

      <button
        type="button"
        aria-label={t("pets:closeReminder")}
        onClick={() => {
          scene.stop();
        }}>
        <X size={15} />
      </button>
    </Panel>);
  });
  scene.after(delay + 6800, () => {
    if (pending) {
      return;
    }

    scene.display(null);
    scene.tap = undefined;
    scene.act(actor, 0, 1750, {
      ...target,
      pose: present ? "play" : "stretch"
    });
  });
}
