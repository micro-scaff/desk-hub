/** 订阅主进程保存成功的宠物快照，按当前时间更新状态与陪伴天数。 */
import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  IPetHome,
  TPetAction,
  TPetKind
} from "../../types";
import {
  settlePet
} from "../../domain";

interface IHomeView {
  home?: IPetHome;
  now: number;
  busy: boolean;
  error: string;
  retry: () => void;
  update: (kind: TPetKind, action: TPetAction, name?: string) => Promise<IPetHome | undefined>;
}

/**
 * 读取档案并在页面可见时更新自然消耗，操作只以主进程返回的数据为准。
 * @param active 当前是否显示养成页。
 * @returns 档案、加载状态以及写入操作。
 */
export default function usePetHome(active: boolean): IHomeView {
  const [
    home,
    setHome
  ] = useState<IPetHome>();

  const [
    now,
    setNow
  ] = useState(Date.now);

  const [
    message,
    setMessage
  ] = useState("");

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    attempt,
    setAttempt
  ] = useState(0);

  useEffect(() => {
    if (!active) {
      return;
    }

    let pending = true;

    const api = window.deskHub.pets;

    const off = api.onChange(next => {
      pending = false;
      setHome(next);
      setNow(Date.now());
    });

    void api.read().then(initial => {
      if (!pending) {
        return;
      }

      setHome(initial);
      setMessage("");
      setNow(Date.now());
    }).catch(error => {
      if (pending) {
        setMessage(describeError(error));
      }
    });
    let timer: number;

    // 临近午夜时提前刷新，普通时段仍按半分钟更新自然消耗。
    const schedule = (): void => {
      const instant = Date.now();

      const midnight = new Date(instant).setHours(24, 0, 0, 0);

      timer = window.setTimeout(() => {
        setNow(Date.now());
        schedule();
      }, Math.min(midnight - instant, 30_000));
    };

    schedule();

    return () => {
      pending = false;
      off();
      window.clearTimeout(timer);
    };
  }, [
    active,
    attempt
  ]);

  /**
   * 将一次操作交给主进程串行处理，由广播同时刷新本页和桌面窗口。
   * @param kind 要操作的宠物。
   * @param action 操作名称。
   * @param name 改名时输入的新名称。
   * @returns 保存后的档案，操作失败时为空。
   */
  async function update(kind: TPetKind, action: TPetAction, name?: string): Promise<IPetHome | undefined> {
    if (busy) {
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      return await window.deskHub.pets.update(kind, action, name);
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
      setNow(Date.now());
    }
  }

  return {
    home: home && {
      ...home,
      cat: settlePet(home.cat, now),
      dog: settlePet(home.dog, now)
    },
    now,
    busy,
    error: message,
    update,
    retry: () => {
      setMessage("");
      setAttempt(attempt + 1);
    }
  };
}
