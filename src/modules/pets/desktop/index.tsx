/** 独立桌面浮层只订阅已保存的宠物档案，不在渲染进程重复结算养成状态。 */
import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  ComponentProps,
  JSX
} from "react";

import type {
  IPetHome,
  TPetKind
} from "../types";
import {
  getGrowth
} from "../domain";
import PetActor from "../animation/PetActor/PetActor";
import startRoaming from "./startRoaming";
import styles from "./desktop.module.css";

type TMotion = Pick<ComponentProps<typeof PetActor>, "pose" | "facing">;

interface IWalkerProps {
  kind: TPetKind;
  xp: number;
}

/**
 * 每只宠物独立播放位移和互动，成长或改名时保留当前路线。
 * @param props 宠物种类与累计经验。
 * @param props.kind 决定角色外观和跑动路线的种类。
 * @param props.xp 计算宠物尺寸所需的累计经验。
 * @returns 尺寸随成长阶段变化的宠物图层。
 */
function Walker({
  kind, xp
}: IWalkerProps): JSX.Element {
  const elementRef = useRef<HTMLDivElement>(null);

  const [
    motion,
    setMotion
  ] = useState<TMotion>({
    pose: "idle",
    facing: kind === "cat" ? "right" : "left"
  });

  const {
    stage
  } = getGrowth(xp);

  useLayoutEffect(() => {
    if (!elementRef.current) {
      return;
    }

    const movement = startRoaming(elementRef.current, kind, setMotion);

    const unsubscribe = window.deskHub.pets.onChange((_home, changed, action) => {
      if (changed === kind && action !== "toggle" && action !== "rename") {
        movement.react(action);
      }
    });

    return () => {
      unsubscribe();
      movement.stop();
    };
  }, [
    kind
  ]);

  return (
    <div
      ref={elementRef}
      className={styles.walker}
      style={{
        width: 110 + 22 * stage
      }}>
      <PetActor
        kind={kind}
        stage={stage}
        {...motion} />
    </div>
  );
}

/**
 * 首次拿到档案并挂载透明浮层后再通知主进程显示，避免闪过空白窗口。
 * @returns 与桌面工作区等大的透明图层。
 */
export default function PetDesktop(): JSX.Element {
  const [
    home,
    setHome
  ] = useState<IPetHome>();

  const loaded = Boolean(home);

  useLayoutEffect(() => {
    const {
      pets
    } = window.deskHub;

    let pending = true;

    const unsubscribe = pets.onChange(next => {

      // 窗口加载期间可能刚好收到更新，旧的读取结果不能盖过新档案。
      pending = false;
      setHome(next);
    });

    void pets.read().then(initial => {
      if (pending) {
        setHome(initial);
      }
    }).catch(() => {
      if (pending) {
        pets.ready(false);
      }
    });

    return () => {
      pending = false;
      unsubscribe();
    };
  }, []);

  useLayoutEffect(() => {
    if (loaded) {
      window.deskHub.pets.ready();
    }
  }, [
    loaded
  ]);

  return (
    <div className={styles.desktop}>
      {home?.cat.roaming && (
        <Walker
          kind="cat"
          xp={home.cat.xp} />
      )}

      {home?.dog.roaming && (
        <Walker
          kind="dog"
          xp={home.dog.xp} />
      )}
    </div>
  );
}
