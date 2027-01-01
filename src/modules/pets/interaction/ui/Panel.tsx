/** 轻量提示只在明确可操作的按钮区域接收鼠标。 */
import type {
  JSX,
  ReactNode
} from "react";

import {
  clamp
} from "@/shared/utils/geometry";

import type IActor from "../stage/IActor";
import styles from "./menu.module.css";

interface IProps {
  actor: IActor;
  children: ReactNode;
}

/**
 * 在角色上下方择空放置消息，兼容工作区边缘。
 * @param props 角色位置和提示内容。
 * @returns 屏幕内的消息条。
 */
export default function Panel(props: IProps): JSX.Element {
  const {
    actor, children
  } = props;

  const {
    x, y, size
  } = actor;

  const above = y - size / 2 > 84;

  return (
    <div
      role="status"
      className={styles.panel}
      onPointerDown={event => {
        event.preventDefault();
      }}
      style={{
        left: clamp(x - 130, 6, window.innerWidth - 266),
        bottom: above ? window.innerHeight - y + size / 2 + 6 : undefined,
        top: above ? undefined : y + size / 2 + 6
      }}>
      {children}
    </div>
  );
}
