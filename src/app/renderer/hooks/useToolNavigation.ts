/**
 * 管理工具激活、设置入口、跨工具识别和已打开的页面。
 */
import {
  useState,
  useCallback,
  useEffect
} from "react";

import type {
  ISettings
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";
import type {
  IImageInput
} from "@/shared/utils/image";

interface ISettingsEntry {
  section?: "general" | "tools" | "audio";
  revision: number;
}

interface IToolNavigation {
  settings?: ISettingsEntry;
  expanded: boolean;
  setExpanded: (open: boolean) => void;
  page: TPage;
  backTarget: TToolId | undefined;
  opened: Set<TPage>;
  visible: TToolId[];
  image?: IImageInput & { id: string };
  navigate: (page: TPage, section?: ISettingsEntry["section"]) => void;
  openGeneral: () => void;
  openAudio: () => void;
  extract: (blob: Blob) => void;
}

/**
 * 协调主窗口、搜索和托盘导航，保留各工具的编辑状态。
 * @param enabled 当前工具开关。
 * @returns 页面状态和导航操作。
 */
export function useToolNavigation(enabled: ISettings["enabled"]): IToolNavigation {
  const visible = toolIds.filter(id => {
    return enabled[id];
  });

  // 关闭全部工具后仍可进入设置，重新启用需要的工具。
  const home = visible.at(0);

  // 进入设置时保留当前工具，即使从托盘再次打开设置也能原路返回。
  const [
    tool,
    setTool
  ] = useState(home);

  const [
    settings,
    setSettings
  ] = useState<ISettingsEntry | undefined>(home === undefined ? {
    revision: 0
  } : undefined);

  const page = settings || !tool ? "settings" : tool;

  // 记录已打开的页面，切换工具时保留页面上的编辑状态。
  const [
    opened,
    setOpened
  ] = useState<Set<TPage>>(() => {
    return new Set([
      home ?? "settings"
    ]);
  });

  const [
    image,
    setImage
  ] = useState<IToolNavigation["image"]>();

  const [
    expanded,
    setExpanded
  ] = useState(false);

  const navigate = useCallback<IToolNavigation["navigate"]>((next, section) => {

    // 托盘和识别也可以再次打开同一页，不应让工具箱挡住新的结果。
    setExpanded(false);

    if (next === "settings") {
      setSettings(previous => {

        // 普通入口保留当前设置页。指定入口始终定位到对应分区。
        return !section && previous ? previous : {
          section,
          revision: (previous?.revision ?? 0) + 1
        };
      });
    } else {
      setSettings(undefined);
      setTool(next);
    }

    setOpened(previous => {
      return (previous.has(next) ? previous : new Set([
        ...previous,
        next
      ]));
    });
  }, []);

  /**
   * 由截图和引导进入常规设置。
   * @returns {void} 无返回值。
   */
  const openGeneral = useCallback(() => {
    navigate("settings", "general");
  }, [
    navigate
  ]);

  /**
   * 由录屏进入音频设备设置。
   * @returns {void} 无返回值。
   */
  const openAudio = useCallback(() => {
    navigate("settings", "audio");
  }, [
    navigate
  ]);

  const extract = useCallback((blob: Blob) => {
    setImage({
      id: crypto.randomUUID(),
      blob,
      name: "屏幕截图.png"
    });
    navigate("ocr");
  }, [
    navigate
  ]);

  useEffect(() => {
    const api = window.deskHub;

    const removeNavigate = api.onNavigate(page => {
      if (page === "settings" || toolIds.includes(page)) {
        navigate(page);
      }
    });

    const removeExtract = api.onExtract(bytes => {
      return extract(new Blob([
        new Uint8Array(bytes)
      ], {
        type: "image/png"
      }));
    });

    api.navigationReady();

    return () => {
      removeNavigate();
      removeExtract();
    };
  }, [
    navigate,
    extract
  ]);

  if (page !== "settings" && enabled[page] === false) {
    navigate(home ?? "settings");
  }

  if (image && !enabled.ocr) {
    setImage(undefined);
  }

  return {
    page,
    settings,
    expanded,
    setExpanded,
    backTarget: tool && visible.includes(tool) ? tool : home,
    opened,
    visible,
    openGeneral,
    openAudio,
    image,
    navigate,
    extract
  };
}
