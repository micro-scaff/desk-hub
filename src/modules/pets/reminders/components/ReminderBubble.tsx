/** 在桌宠旁展示当前提醒并跟随目标位置。 */
import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  JSX,
  RefObject
} from "react";
import {
  createPortal
} from "react-dom";

import bridge from "../../ipc/bridge";
import type {
  TPetKind
} from "../../types";
import type ICard from "../domain/ICard";
import policy from "../domain/policy";
import CardContent from "./CardContent";
import ui from "../../styles";
import styles from "./reminder.module.css";

interface IProps {
  kind: TPetKind;
  anchor: RefObject<HTMLDivElement | null>;
  onPose: (pose?: "idle" | "stretch" | "rest") => void;
}

/**
 * 仅承载本次提醒的宠物停止移动。浮层使用工作区坐标，不受朝向和位移影响。
 * @param props 桌面宠物信息。
 * @param props.kind 当前角色。
 * @param props.anchor 用于测量角色位置的元素。
 * @param props.onPose 临时接管姿态，结束时交还。
 * @returns 可见提醒或空节点。
 */
export default function ReminderBubble({
  kind, anchor, onPose
}: IProps): JSX.Element | null {
  const [
    card,
    setCard
  ] = useState<ICard>();

  const panelRef = useRef<HTMLDivElement>(null);

  const token = card?.token;

  const mode = card?.mode;

  useLayoutEffect(() => {
    return bridge.pets.reminders.subscribe(next => {
      setCard(next?.kind === kind ? next : undefined);
    });
  }, [
    kind
  ]);

  useLayoutEffect(() => {
    const bubble = panelRef.current;

    const target = anchor.current;

    if (!bubble || !target || !token) {
      return;
    }

    onPose(mode === "accepted" ? "rest" : (mode === "rest" ? "stretch" : "idle"));
    const poseTimer = mode === "rest" ? window.setTimeout(() => {
      onPose("idle");
    }, 2500) : undefined;

    function place(): void {
      if (!bubble || !target) {
        return;
      }

      const rect = target.getBoundingClientRect();

      const x = rect.x + (rect.width - bubble.offsetWidth) / 2;

      const y = rect.top > bubble.offsetHeight + 18
        ? rect.top - bubble.offsetHeight - 8 : rect.bottom + 8;

      bubble.style.left = `${Math.max(8, Math.min(x, window.innerWidth - bubble.offsetWidth - 8))}px`;
      bubble.style.top = `${Math.max(8, Math.min(y, window.innerHeight - bubble.offsetHeight - 8))}px`;
    }

    const observer = new ResizeObserver(place);

    // 拖动只改变位移，不会触发尺寸观察。同步跟随，保留当前提醒与剩余时间。
    const movement = new MutationObserver(place);

    movement.observe(target, {
      attributes: true,
      attributeFilter: [
        "style"
      ]
    });
    observer.observe(target);
    observer.observe(bubble);
    place();
    observer.observe(document.documentElement);

    let hovering = false;

    let focused = false;

    const release = bridge.pets.reminders.onHold((held, active) => {
      focused = held === token && active;
    });

    const off = bridge.pets.onCursor((x, y) => {
      const bounds = bubble.getBoundingClientRect();

      hovering = x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
    });

    let remaining = mode === "accepted" ? 2000 : policy.displayMs;

    const timer = window.setInterval(() => {
      if (document.hidden || target.dataset.petGrab || (mode !== "accepted" && (hovering || focused || bubble.contains(document.activeElement)))) {
        return;
      }

      remaining -= 250;

      if (remaining <= 0) {
        bridge.pets.reminders.decide(token, "dismiss");
        window.clearInterval(timer);
      }
    }, 250);

    return () => {
      window.clearTimeout(poseTimer);
      window.clearInterval(timer);
      movement.disconnect();
      observer.disconnect();
      release();
      off();
      onPose();
    };
  }, [
    token,
    mode,
    anchor,
    onPose
  ]);

  return card ? createPortal(<div
    onPointerDownCapture={event => {

      // 桌面按钮保留点击动作，不让浏览器把键盘焦点移到浮层。
      event.preventDefault();
    }}
    data-mode={mode}
    className={`${ui.scope} ${styles.bubble}`}
    ref={panelRef}
    role="status">
    <CardContent card={card} />
  </div>, document.body) : null;
}
