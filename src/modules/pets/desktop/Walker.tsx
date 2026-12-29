import {
  useLayoutEffect,
  useState,
  useRef
} from "react";
import type {
  JSX
} from "react";
import {
  createPortal
} from "react-dom";

import {
  Heart
} from "lucide-react";

import t from "@/i18";

import type {
  IPet,
  TPetKind
} from "../types";
import type IAvatarProps from "../contracts/IAvatarProps";
import AvatarHost from "../integration/AvatarHost";
import {
  ReminderBubble
} from "../reminders";
import {
  petRules
} from "../domain";
import watchReaction from "../utils/watchReaction";
import attachPetDrag from "./attachPetDrag";
import startRoaming from "./startRoaming";
import useHover from "./useHover";
import styles from "./desktop.module.css";

interface IWalker {
  kind: TPetKind;
  pet: IPet;
  stage: IAvatarProps["stage"];
}

/**
 * 每只宠物独立协调漫游、悬停与气泡，菜单采用工作区坐标。
 * @param props 当前角色。
 * @param props.kind 猫狗身份。
 * @param props.pet 个人偏好和外观。
 * @param props.stage 实际成长阶段。
 * @returns 带有提醒和可选互动菜单的桌面角色。
 */
export default function Walker({
  kind, pet, stage
}: IWalker): JSX.Element {
  const anchorRef = useRef<HTMLDivElement>(null);

  const controllerRef = useRef<ReturnType<typeof startRoaming>>(undefined);

  const [
    notice,
    setNotice
  ] = useState<"idle" | "stretch" | "rest">();

  const [
    motion,
    setMotion
  ] = useState<Pick<IAvatarProps, "pose" | "paused" | "facing" | "gait">>({
    pose: "idle"
  });

  const [
    touches,
    setTouches
  ] = useState(0);

  const mode = pet.roamingMode ?? "quiet";

  useLayoutEffect(() => {
    const element = anchorRef.current;

    if (!element) {
      return;
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    let off: (() => void) | undefined;

    const start = (): void => {
      off?.();
      controllerRef.current?.stop();
      controllerRef.current = startRoaming(element, kind, setMotion, preference.matches ? "fixed" : mode);
      const detach = attachPetDrag(element, controllerRef.current);

      const unsubscribe = watchReaction(kind, (reaction, remaining) => {
        controllerRef.current?.react(reaction.pose, remaining);
      });

      off = () => {
        unsubscribe();
        detach();
      };
    };

    start();
    preference.addEventListener("change", start);

    return () => {
      preference.removeEventListener("change", start);
      off?.();
      controllerRef.current?.stop();
    };
  }, [
    mode,
    kind
  ]);

  useLayoutEffect(() => {
    if (!pet.rightClickMove || mode !== "active" || notice) {
      return;
    }

    return window.deskHub.pets.onDestination((x, y) => {
      if (!document.hidden && !document.querySelector("[data-pet-grab]")) {
        controllerRef.current?.moveTo({
          x,
          y
        });
      }
    });
  }, [
    mode,
    pet.rightClickMove,
    notice
  ]);

  const {
    menuRef, point
  } = useHover(anchorRef, controllerRef, Boolean(pet.interaction), Boolean(notice), mode);

  return (
    <div
      className={styles.walker}
      data-pet-body={kind}
      ref={anchorRef}
      style={{
        width: Math.round(petRules.stages[stage].desktopSizePx * (pet.desktopScale ?? 100) / 100)
      }}>
      <AvatarHost
        scene="desktop"
        selection={pet.avatar}
        kind={kind}
        stage={stage}
        facing={motion.facing}
        gait={motion.gait}
        petting={touches > 0}
        paused={!notice && motion.paused}
        pose={notice && notice !== "idle" ? notice : motion.pose} />

      {touches > 0 && (
        <Heart
          key={touches}
          className={styles.heart}
          onAnimationEnd={() => {
            setTouches(0);
          }} />
      )}

      <ReminderBubble
        kind={kind}
        anchor={anchorRef}
        onPose={setNotice} />

      {point && !notice && createPortal(<div
        className={styles.menu}
        ref={menuRef}
        style={point}>
        <button
          type="button"
          onClick={() => {
            setTouches(count => {
              return count + 1;
            });
            controllerRef.current?.react("pet");
          }}>
          {t("pets:petting")}
        </button>

        <button
          type="button"
          onClick={() => {
            void window.deskHub.pets.garden(kind);
          }}>
          {t("pets:openGarden")}
        </button>
      </div>, document.body)}
    </div>
  );
}
