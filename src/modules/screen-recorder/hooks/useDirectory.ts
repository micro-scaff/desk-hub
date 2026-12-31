import {
  useEffect,
  useSyncExternalStore
} from "react";

interface IState {
  folder: string;
  defaultFolder: string;
  pending: boolean;
  failed: boolean;
}

const listeners = new Set<() => void>();

const store: { current: IState } = {
  current: {
    folder: "",
    defaultFolder: "",
    pending: false,
    failed: false
  }
};

function snapshot(): IState {
  return store.current;
}

function publish(change: Partial<IState>): void {
  store.current = {
    ...store.current,
    ...change
  };

  for (const notify of listeners) {
    notify();
  }
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);

  return () => {
    listeners.delete(notify);
  };
}

async function update(choose: boolean | "reset"): Promise<void> {
  if (store.current.pending) {
    return;
  }

  publish({
    pending: true,
    failed: false
  });

  try {
    const api = window.deskHub.recorder;

    const defaultFolder = store.current.defaultFolder || await api.directory("default");

    const folder = await api.directory(choose);

    publish({
      folder,
      defaultFolder,
      pending: false
    });
  } catch (error) {
    publish({
      pending: false,
      failed: true
    });

    throw error;
  }
}

/**
 * 在通用设置中读取和更新录制文件的保存目录。
 * @returns 当前保存位置、默认位置、加载结果及目录操作。
 */
export default function useDirectory(): IState & {update: typeof update} {
  const current = useSyncExternalStore(subscribe, snapshot);

  useEffect(() => {
    if (!store.current.folder) {
      void update(false).catch(() => {

        // 读取失败时允许用户从界面重试。
      });
    }
  }, []);

  return {
    ...current,
    update
  };
}
