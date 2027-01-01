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

import type {
  IPetHome
} from "../types";
import type IAvatarProps from "../contracts/IAvatarProps";
import {
  desktopRoster,
  getGrowth
} from "../domain";
import World from "../interaction/stage/World";
import watchWorld from "../interaction/stage/watchWorld";
import Walker from "./Walker";
import watchDesktopInput from "./watchDesktopInput";
import styles from "./desktop.module.css";

/**
 * 首次挂载后通知主进程显示，原画仅覆盖已在桌面上的猫咪。
 * @returns 与桌面工作区等大的透明图层。
 */
export default function PetDesktop(): JSX.Element {
  const [
    home,
    setHome
  ] = useState<IPetHome>();

  const [
    catPreview,
    setCatPreview
  ] = useState<IAvatarProps["stage"] | null>(null);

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
    return window.deskHub.pets.avatars.onCatPreview(setCatPreview);
  }, []);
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
      {home && desktopRoster(home).pets.map(([
        kind,
        pet
      ]) => {
        const preview = kind === "cat" ? catPreview : null;

        return (
          <Walker
            key={kind}
            kind={kind}
            world={world}
            illustrated={preview !== null}
            stage={preview ?? getGrowth(pet, home.usage).stage}
            pet={pet} />
        );
      })}

      {overlay}
    </div>
  );
}
