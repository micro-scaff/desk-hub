import {
  useEffect,
  useState
} from "react";

import preferencesKey from "../utils/palette/preferencesKey";
import readPreferences from "../utils/palette/readPreferences";
import savePreferences from "../utils/palette/savePreferences";
import type IPreferences from "../utils/palette/IPreferences";

/**
 * 加载绘图偏好并保存调色板与笔尖等设置。
 * @param setNotice 偏好读写失败时展示提示的回调。
 * @returns 当前偏好和局部更新函数。
 */
export default function useDrawingPreferences(setNotice: (message: string) => void): {
  prefs: IPreferences;
  savePrefs: (patch: Partial<IPreferences>) => void;
} {
  const [
    prefs,
    setPrefs
  ] = useState(readPreferences);

  useEffect(() => {
    function sync(): void {
      setPrefs(readPreferences());
    }

    window.addEventListener("storage", sync);
    window.addEventListener(preferencesKey, sync);

    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(preferencesKey, sync);
    };
  }, []);

  function savePrefs(patch: Partial<IPreferences>): void {
    const next = {
      ...readPreferences(),
      ...patch
    };

    if (!savePreferences(next)) {
      setPrefs(next);
      setNotice("偏好保存失败，修改仅对当前编辑器生效。");
    }
  }

  return {
    prefs,
    savePrefs
  };
}
