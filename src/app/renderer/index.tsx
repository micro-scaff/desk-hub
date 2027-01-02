/**
 * 根据窗口参数挂载独立视图，并同步应用主题。
 */
import {
  useEffect,
  useState
} from "react";
import type {
  ComponentType,
  JSX
} from "react";
import {
  useTranslation
} from "react-i18next";

import {
  createRoot
} from "react-dom/client";

import prepareRendererLanguage from "@/i18/renderer";
import petBridge from "@/modules/pets/ipc/bridge";
import SelectionKeysContext from "@/shared/capture/SelectionKeysContext";
import preferencesKey from "@/shared/capture/utils/palette/preferencesKey";
import {
  applyTheme
} from "@/theme/apply";
import type {
  ISettings
} from "@/settings/schema";
import "@/theme/tokens.css";
import "@/theme/controls.css";
import "../petLanguage";

type TView = ComponentType<{ prefs: ISettings }>;

interface IRootProps {
  initial: ISettings;
  view: TView;
}

/**
 * 与设置并行加载当前窗口的入口，避免新建浮层时先渲染一次空白占位页。
 * @returns 当前窗口对应的页面组件。
 */
async function loadView(): Promise<TView> {
  const params = new URLSearchParams(location.search);

  if (params.has("recordBar")) {
    const {
      default: Bar
    } = await import("@/modules/screen-recorder/components/Controls/Bar");

    return Bar;
  }

  if (params.has("recordOverlay")) {
    const {
      default: Overlay
    } = await import("@/modules/screen-recorder/components/Controls/Overlay");

    return Overlay;
  }

  if (params.has("pets")) {
    const {
      default: PetDesktop
    } = await import("@/modules/pets/desktop");

    return PetDesktop;
  }

  if (params.has("scrollBar")) {
    const {
      ScrollBar
    } = await import("@/modules/scroll/components");

    return ScrollBar;
  }

  if (params.has("pin")) {
    const {
      PinWindow
    } = await import("@/modules/screenshot/components");

    return PinWindow;
  }

  if (params.has("overlay")) {
    const {
      default: CaptureOverlay
    } = await import("./components/CaptureOverlay");

    return CaptureOverlay;
  }

  if (params.has("note")) {
    const {
      StickyWindow
    } = await import("@/modules/notes/components");

    return StickyWindow;
  }

  const {
    App
  } = await import("./components");

  return App;
}

function syncPalette(prefs:ISettings):void {
  if(!prefs.annotation) {
    return;
  }

  try{
    const text = JSON.stringify(prefs.annotation);

    if(localStorage.getItem(preferencesKey) !== text) {
      localStorage.setItem(preferencesKey, text);
      window.dispatchEvent(new Event(preferencesKey));
    }
  }catch{
    console.warn("本地调色板不可用。");
  }
}

/**
 * 根据最新设置更新主题和截图按键，保留各窗口已打开的编辑状态。
 * @param props 初始设置和当前窗口入口。
 * @param props.initial 首次挂载时的应用设置。
 * @param props.view 由窗口参数决定的视图组件。
 * @returns 包含实时截图按键的窗口视图。
 */
function Root({
  initial, view
}: IRootProps): JSX.Element {

  // 全局取词函数本身不订阅变化。在现有组件树内刷新文案，保留工具和编辑状态。
  useTranslation("common", {
    bindI18nStore: "added removed"
  });
  const View = view;

  const [
    prefs,
    setPrefs
  ] = useState(initial);

  useEffect(() => {
    return window.deskHub.onSettings(next => {
      syncPalette(next);
      applyTheme(next.appearance);
      setPrefs(next);
    });
  }, []);

  return (
    <SelectionKeysContext value={prefs.selectionKeys}>
      <View prefs={prefs} />
    </SelectionKeysContext>
  );
}

const container = document.querySelector<HTMLDivElement>("#root");

if (!container) {
  throw new Error("应用窗口缺少根节点。");
}

// 开发热更新可能再次执行入口。先标记当前文档，避免异步读取设置时再挂载一套页面。
if (!container.dataset.mounted && !container.hasChildNodes()) {
  container.dataset.mounted = "true";
  petBridge.connect(window.deskHub.pets);
  void Promise.all([
    window.deskHub.settings(),
    prepareRendererLanguage().then(loadView)
  ]).then(([
    initial,
    view
  ]) => {
    syncPalette(initial);
    applyTheme(initial.appearance);
    createRoot(container).render(<Root
      initial={initial}
      view={view} />);
  });
}
