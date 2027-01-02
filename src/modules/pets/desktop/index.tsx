/**
 * 桌面浮层订阅已保存的档案，庭院试看的年龄单独保存到退出预览为止。
 */
import {
  useLayoutEffect,
  useState
} from "react";
import type {
  JSX,
  ReactNode
} from "react";

import bridge from "../ipc/bridge";
import type {
  IPetHome
} from "../types";
import {
  desktopRoster,
  getGrowth
} from "../domain";
import World from "../interaction/stage/World";
import watchWorld from "../interaction/stage/watchWorld";
import Walker from "./components/Walker";
import watchDesktopInput from "./input/watchDesktopInput";
import ui from "../styles";
import styles from "./desktop.module.css";

/**
 * 首次挂载后通知主进程显示，已挂载的各物种分别接收试放信息。
 * @returns 与桌面工作区等大的透明图层。
 */
export default function PetDesktop(): JSX.Element {
  const [
    home,
    setHome
  ] = useState<IPetHome>();

  const [
    overlay,
    setOverlay
  ] = useState<ReactNode>(null);

  const [
    world
  ] = useState(() => {
    return new World(setOverlay);
  });

  useLayoutEffect(watchDesktopInput, []);
  useLayoutEffect(() => {
    return watchWorld(world);
  }, [
    world
  ]);
  useLayoutEffect(() => {
    world.configure(home?.frequency);
  }, [
    world,
    home?.frequency
  ]);

  const loaded = Boolean(home);

  useLayoutEffect(() => {
    const {
      pets
    } = bridge;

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
      bridge.pets.ready();
    }
  }, [
    loaded
  ]);

  return (
    <div className={`${ui.scope} ${styles.desktop}`}>
      {home && desktopRoster(home).pets.map(([
        kind,
        pet
      ]) => {
        return (
          <Walker
            key={kind}
            kind={kind}
            world={world}
            stage={getGrowth(pet, home.usage).stage}
            pet={pet} />
        );
      })}

      {overlay}
    </div>
  );
}
