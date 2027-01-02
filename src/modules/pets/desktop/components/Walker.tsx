/** 单只桌宠的挂载、漫游、照顾和互动。 */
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

import type {
  IPet,
  TPetKind
} from "../../types";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import AvatarHost from "../../renderer/components/AvatarHost";
import {
  ReminderBubble
} from "../../reminders";
import {
  petRules
} from "../../domain";
import useDestination from "../hooks/useDestination";
import type {
  ICue
} from "../../interaction";
import type World from "../../interaction/stage/World";
import dragFeedback from "../../interaction/behavior/dragFeedback";
import watchCare from "../care/watchCare";
import PetMenu from "../../interaction/ui/PetMenu";
import attachPetDrag from "../input/attachPetDrag";
import startRoaming from "../roaming/startRoaming";
import useHover from "../hooks/useHover";
import useModel from "../hooks/useModel";
import watchRoamingMode from "../roaming/watchRoamingMode";
import styles from "../desktop.module.css";

interface IWalker {
  kind: TPetKind;
  pet: IPet;
  stage: IAvatarProps["stage"];
  world: World;
}

/**
 * 提醒和照顾覆盖临时动作，预览年龄时沿用原本的桌面交互。
 * @param props 角色档案、成长阶段与同一桌面的互动调度器。
 * @returns 带有互动菜单和提醒的桌面角色。
 */
export default function Walker(props: IWalker): JSX.Element {
  const {
    kind, pet, world
  } = props;

  const anchorRef = useRef<HTMLDivElement>(null);

  const controllerRef = useRef<ReturnType<typeof startRoaming>>(undefined);

  const [
    initial
  ] = useState(pet);

  const [
    gaze
  ] = useState({
    x: 0,
    y: 0,
    weight: 0
  });

  const [
    notice,
    setNotice
  ] = useState<"idle" | "stretch" | "rest">();

  const [
    cue,
    setCue
  ] = useState<ICue>();

  const [
    motion,
    setMotion
  ] = useState<Pick<IAvatarProps, "pose" | "paused" | "facing" | "gait">>({
    pose: "idle"
  });

  const mode = pet.roamingMode ?? "quiet";

  useLayoutEffect(() => {
    const element = anchorRef.current;

    if (!element) {
      return;
    }

    const nest = initial.interaction ? initial.memory?.nest : undefined;

    const controller = startRoaming(element, kind, setMotion, "fixed", nest && nest.count >= 2 ? nest : undefined);

    controllerRef.current = controller;
    const player = {
      element,
      kind,
      controller,
      gaze,
      show: setCue,
      pet: initial,
      busyUntil: 0,
      menu: false,
      notice: false
    };

    world.players.set(kind, player);
    const detach = attachPetDrag(element, controller, dragFeedback(world, player));

    const unsubscribe = watchCare(player, world);

    return () => {
      if (world.scene?.has(kind)) {
        world.scene.stop();
      }

      world.players.delete(kind);
      unsubscribe();
      detach();
      controller.stop();
      controllerRef.current = undefined;
    };
  }, [
    kind,
    world,
    initial,
    gaze
  ]);
  useLayoutEffect(() => {
    return watchRoamingMode(controllerRef.current, mode);
  }, [
    mode,
    kind
  ]);
  useDestination(world, controllerRef, Boolean(pet.rightClickMove && mode === "active" && !notice));
  const {
    menuRef, point
  } = useHover(anchorRef, controllerRef, Boolean(pet.interaction && !cue), Boolean(notice), mode);

  const {
    stage, input
  } = useModel(kind, props.stage, notice ? undefined : cue);

  useLayoutEffect(() => {
    world.sync(kind, pet, Boolean(notice), Boolean(point), stage);
  }, [
    kind,
    stage,
    pet,
    world,
    notice,
    point
  ]);
  const pose = notice && notice !== "idle" ? notice : cue?.pose ?? (cue ? "idle" : motion.pose);

  return (
    <div
      className={styles.walker}
      data-pet-body={kind}
      ref={anchorRef}
      style={{
        width: petRules.desktopSize(stage, pet.desktopScale)
      }}>
      <AvatarHost
        grouped
        {...input}
        scene="desktop"
        selection={pet.avatar}
        kind={kind}
        stage={stage}
        facing={cue?.facing ?? motion.facing}
        gaze={pet.interaction ? gaze : undefined}
        gesture={cue?.gesture}
        gait={(cue ?? motion).gait}
        paused={!cue && !notice && motion.paused}
        pose={pose} />

      <ReminderBubble
        kind={kind}
        anchor={anchorRef}
        onPose={setNotice} />

      {point && !notice && !cue && createPortal(<PetMenu
        kind={kind}
        world={world}
        point={point}
        menuRef={menuRef} />, document.body)}
    </div>
  );
}
