/**
 * 庭院收藏盒显示当前宠物的性格、好友、常玩游戏及来自伙伴们的赠礼。
 */
import type {
  JSX
} from "react";

import {
  X
} from "lucide-react";

import t from "../../i18";
import {
  adoptedPets,
  getGrowth
} from "../../domain";
import type {
  IPetHome,
  TPetKind
} from "../../types";
import AvatarHost from "../../renderer/components/AvatarHost";
import GiftIcon from "./GiftIcon";
import favorite from "./favorite";
import gifts from "./gifts";
import personality from "./personality";
import styles from "./MemoryBox.module.css";

interface IProps {
  home: IPetHome;
  kind: TPetKind;
  close: () => void;
}

/**
 * 当前宠物的两份礼物始终列出，其余伙伴按实际收礼展示。
 * @param props 收藏盒属性。
 * @param props.home 最新的庭院档案。
 * @param props.kind 庭院里正在查看的宠物。
 * @param props.close 返回庭院。
 * @returns 能随桌面收礼实时更新的收藏盒。
 */
export default function MemoryBox({
  home, kind, close
}: IProps): JSX.Element | null {
  const pet = home[kind];

  if (!pet) {
    return null;
  }

  const trait = personality(kind, pet);

  const game = favorite(pet.memory?.games);

  const id = favorite(pet.memory?.friends);

  const friend = id && home[id];

  const collection = adoptedPets(home).flatMap(([
    source,
    sender
  ]) => {
    return gifts[source].map(gift => {
      return {
        gift,
        source,
        name: sender.name,
        amount: sender.memory?.gifts?.[gift] ?? 0
      };
    });
  });

  const received = collection.filter(item => {
    return item.amount > 0;
  });

  const others = received.filter(item => {
    return item.source !== kind;
  });

  /**
   * 展示已收到的数量，尚未收到的礼物保留轮廓和文字提示。
   * @param items 要展示的礼物。
   * @returns 当前分组的礼物列表。
   */
  function shelf(items: typeof collection): JSX.Element {
    return (
      <ul className={styles.shelf}>
        {items.map(({
          gift, source, amount, name
        }) => {
          return (
            <li
              key={gift}
              data-locked={!amount}>
              <GiftIcon
                gift={gift}
                size={42} />

              <div>
                <strong>
                  {t(`pets:gift_${gift}`)}
                </strong>

                <small>
                  {amount ? (source === kind ? `×${amount}` : `${name} · ×${amount}`) : t("pets:memoryLocked")}
                </small>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      <header>
        <h2>
          {t("pets:memoryBox")}
        </h2>

        <small>
          {t("pets:memoryCount", {
            amount: received.length,
            total: Object.values(gifts).flat().length
          })}
        </small>

        <button
          type="button"
          aria-label={t("pets:memoryClose")}
          onClick={close}>
          <X size={18} />
        </button>
      </header>

      <div className={styles.summary}>
        <AvatarHost
          image="avatar"
          kind={kind}
          selection={pet.avatar}
          stage={getGrowth(pet, home.usage).stage}
          scene="garden"
          pose="idle" />

        <div>
          <strong>
            {t("pets:memoryTrait", {
              name: pet.name,
              trait: t(`pets:trait_${trait}`)
            })}
          </strong>

          <p>
            {t(`pets:temper_${trait}`)}
          </p>

          {friend && (
            <p>
              {t("pets:memoryFriend", {
                name: friend.name
              })}
            </p>
          )}

          {game && (
            <p>
              {t("pets:memoryGame", {
                game: t(`pets:gameHub_${game}`)
              })}
            </p>
          )}
        </div>
      </div>

      {shelf(collection.filter(item => {
        return item.source === kind;
      }))}

      {received.length === 0 && (
        <small>
          {t("pets:memoryHint")}
        </small>
      )}

      {others.length > 0 && (
        <>
          <h3>
            {t("pets:memoryOther")}
          </h3>

          {shelf(others)}
        </>
      )}
    </>
  );
}
