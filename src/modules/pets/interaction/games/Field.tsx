/**
 * 操作提示与玩具区共享游戏坐标，空白位置保持桌面穿透。
 */
import type {
  JSX,
  ReactNode
} from "react";

import type IRound from "./IRound";
import styles from "./games.module.css";

/**
 * 将说明放在标题下方，玩具单独贴近宠物。
 * @param props 说明和游戏画面。
 * @param props.round 当前回合。
 * @param props.hint 操作提示或进度。
 * @param props.children 可操作的局内元素。
 * @returns 提示文字和定位好的玩具区。
 */
export default function Field({
  round, hint, children
}: {round: IRound;
hint: string;
children: ReactNode;}): JSX.Element {
  const {
    left, top, width
  } = round.field;

  return (
    <>
      <p role="status">
        {hint}
      </p>

      <div
        className={styles.board}
        style={{
          left,
          top,
          width
        }}>
        {children}
      </div>
    </>
  );
}
