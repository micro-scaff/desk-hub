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

interface IToolNavigation {
  page: TPage;
  backTarget: TToolId | undefined;
  opened: Set<TPage>;
  visible: TToolId[];
  image?: IImageInput & { id: string };
  navigate: (page: TPage) => void;
  extract: (blob: Blob) => void;
}

export function useToolNavigation(enabled: ISettings["enabled"]): IToolNavigation {
  const visible = toolIds.filter(id => {
    return enabled[id];
  });

  // 关闭全部工具后仍可进入设置，重新启用需要的工具。
  const home = visible.at(0);

  const first = home ?? "settings";

  // 进入设置时保留当前工具，即使从托盘再次打开设置也能原路返回。
  const [
    tool,
    setTool
  ] = useState(home);

  const [
    settingsOpen,
    setSettingsOpen
  ] = useState(first === "settings");

  const page = settingsOpen || !tool ? "settings" : tool;

  // 记录已打开的页面，切换工具时保留页面上的编辑状态。
  const [
    opened,
    setOpened
  ] = useState<Set<TPage>>(() => {
    return new Set([
      first
    ]);
  });

  const [
    image,
    setImage
  ] = useState<IToolNavigation["image"]>();

  const navigate = useCallback((next: TPage) => {
    setSettingsOpen(next === "settings");

    if (next !== "settings") {
      setTool(next);
    }

    setOpened(previous => {
      return (previous.has(next) ? previous : new Set([
        ...previous,
        next
      ]));
    });
  }, []);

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

    const removeNavigate = api.onNavigate(navigate);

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
    navigate(first);
  }

  if (image && !enabled.ocr) {
    setImage(undefined);
  }

  return {
    page,
    backTarget: tool && visible.includes(tool) ? tool : home,
    opened,
    visible,
    image,
    navigate,
    extract
  };
}
