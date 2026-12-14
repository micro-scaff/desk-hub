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
  applyTheme(initial.appearance);
  const root = document.querySelector("#root");

  if (!root) {
    throw new Error("应用窗口缺少根节点。");
  }

  createRoot(root).render(<Root initial={initial} />);
});
