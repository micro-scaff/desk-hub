/** 独立桌面浮层只订阅已保存的宠物档案，不在渲染进程重复结算养成状态。 */
import {
  useLayoutEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import type {
  IPetHome
} from "../types";
import {
  getGrowth
} from "../domain";
import Walker from "./Walker";
import watchDesktopInput from "./watchDesktopInput";
import styles from "./desktop.module.css";

/**
 * 首次拿到档案并挂载透明浮层后再通知主进程显示，避免闪过空白窗口。
 * @returns 与桌面工作区等大的透明图层。
 */
export default function PetDesktop(): JSX.Element {
  const [
    home,
    setHome
  ] = useState<IPetHome>();

  useLayoutEffect(watchDesktopInput, []);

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
          stage={getGrowth(home.cat, home.usage).stage}
          pet={home.cat} />
      )}

      {home?.dog.roaming && (
        <Walker
          kind="dog"
          stage={getGrowth(home.dog, home.usage).stage}
          pet={home.dog} />
      )}
    </div>
  );
}
