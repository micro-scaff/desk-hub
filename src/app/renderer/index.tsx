import {
  lazy,
  Suspense,
  useEffect,
  useState
} from "react";

import {
  createRoot
} from "react-dom/client";

import {
  applyTheme
} from "@/theme/apply";
import type {
  ISettings
} from "@/settings/schema";
import "@/theme/tokens.css";

// 截图浮层和主窗口共享入口，按窗口类型加载所需的组件。
const overlay = new URLSearchParams(location.search).has("overlay");

const Overlay = lazy(async () => {
  const {
    Overlay
  } = await import("@/modules/screenshot/components");

  return {
    default: Overlay
  };
});

const App = lazy(async () => {
  const {
    App
  } = await import("./components");

  return {
    default: App
  };
});

function Root({
  initial
}: { initial: ISettings }): React.JSX.Element {
  const [
    prefs,
    setPrefs
  ] = useState(initial);

  useEffect(() => {
    return window.deskHub.onSettings(next => {
      applyTheme(next.appearance);
      setPrefs(next);
    });
  }, []);

  return (
    <Suspense>
      {overlay ? <Overlay /> : <App prefs={prefs} />}
    </Suspense>
  );
}

window.deskHub.settings().then(initial => {

  // 首次渲染前写入主题变量，避免窗口启动时短暂显示默认配色。
  applyTheme(initial.appearance);
  const root = document.querySelector("#root");

  if (!root) {
    throw new Error("应用窗口缺少根节点。");
  }

  createRoot(root).render(<Root initial={initial} />);
});
