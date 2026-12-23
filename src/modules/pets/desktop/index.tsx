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
  IPet,
  IPetHome,
  TPetKind
} from "../types";
import {
  getGrowth
} from "../domain";
import AvatarHost from "../avatars/integration/AvatarHost";
import startRoaming from "./startRoaming";
import styles from "./desktop.module.css";

type TMotion = Pick<ComponentProps<typeof AvatarHost>, "paused" | "pose" | "facing">;

interface IWalkerProps {
  kind: TPetKind;
  pet: IPet;
}

/**
 * 每只宠物独立播放位移和互动，成长或改名时保留当前路线。
 * @param props 宠物种类与累计经验。
 * @param props.kind 决定角色外观和跑动路线的种类。
 * @param props.pet 当前宠物的成长与桌面偏好。
 * @returns 尺寸随成长阶段变化的宠物图层。
 */
function Walker({
  kind, pet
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
  } = getGrowth(pet.xp);

  const mode = pet.roamingMode ?? "quiet";

  useLayoutEffect(() => {
    if (!elementRef.current) {
      return;
    }

    const element = elementRef.current;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    const start = (): ReturnType<typeof startRoaming> => {
      return startRoaming(element, kind, setMotion, preference.matches ? "fixed" : mode);
    };

    let movement = start();

    const restart = (): void => {
      movement.stop();
      movement = start();
    };

    preference.addEventListener("change", restart);

    const offCursor = window.deskHub.pets.onCursor((x, y) => {
      const bounds = element.getBoundingClientRect();

      movement.hover(x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom);
    });

    const unsubscribe = window.deskHub.pets.onChange((_home, changed, action) => {
      if (changed !== kind) {
        return;
      }

      switch(action) {
        case "feed":
        case "play":
        case "rest": {
          movement.react(action);

          break;
        }
        default:
      }
    });

    return () => {
      preference.removeEventListener("change", restart);
      offCursor();
      unsubscribe();
      movement.stop();
    };
  }, [
    kind,
    mode
  ]);

  return (
    <div
      ref={elementRef}
      className={styles.walker}
      style={{
        width: 138 + 27 * stage
      }}>
      <AvatarHost
        scene="desktop"
        selection={pet.avatar}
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
          pet={home.cat} />
      )}

      {home?.dog.roaming && (
        <Walker
          kind="dog"
          pet={home.dog} />
      )}
    </div>
  );
}
