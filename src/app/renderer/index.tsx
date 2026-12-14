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

const note = new URLSearchParams(location.search).has("note");

const pin = new URLSearchParams(location.search).has("pin");

const PinWindow = lazy(async () => {
  const {
    PinWindow: Component
  } = await import("@/modules/screenshot/components");

  return {
    default: Component
  };
});

const StickyWindow = lazy(async () => {
  const {
    StickyWindow: Component
  } = await import("@/modules/notes/components");

  return {
    default: Component
  };
});

const toolbar = new URLSearchParams(location.search).has("scrollBar");

const ScrollBar = lazy(async () => {
  const {
    ScrollBar: Component
  } = await import("@/modules/screenshot/components");

  return {
    default: Component
  };
});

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

function WindowContent({
  prefs
}: { prefs: ISettings }): React.JSX.Element {
  if (toolbar) {
    return <ScrollBar />;
  }

  if (pin) {
    return <PinWindow />;
  }

  if (note) {
    return <StickyWindow />;
  }

  return overlay ? <Overlay /> : <App prefs={prefs} />;
}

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
      <WindowContent prefs={prefs} />
    </Suspense>
  );
}

const container = document.querySelector<HTMLDivElement>("#root");

if (!container) {
  throw new Error("应用窗口缺少根节点。");
}

// 开发热更新可能再次执行入口。先标记当前文档，避免异步读取设置时再挂载一套页面。
if (!container.dataset.mounted && !container.hasChildNodes()) {
  container.dataset.mounted = "true";
  void window.deskHub.settings().then(initial => {
    applyTheme(initial.appearance);
    createRoot(container).render(<Root initial={initial} />);
  });
}
