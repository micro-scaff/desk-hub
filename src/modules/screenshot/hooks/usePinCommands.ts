/**
 * 处理贴图窗口的工具栏操作和主进程菜单命令。
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";
import useEditorNotice from "@/shared/capture/hooks/useEditorNotice";

import type TPinCommand from "../types/TPinCommand";
import type IPinState from "../types/IPinState";

type TMode = "crop" | "region" | "pick" | "size" | "annotate";
interface IPinActions {
  notice: string;
  setNotice: (value: string) => void;
  mode?: TMode;
  cancel: () => void;
  run: (command: TPinCommand, delta?: number) => Promise<void>;
}

/**
 * 根据贴图类型和图片加载状态分派窗口与内容命令。
 * @param state 来自主进程的最新贴图状态。
 * @param decoded 当前版本的图片是否已解码。
 * @returns 操作模式、状态提示及命令处理方法。
 */
export default function usePinCommands(state: IPinState | undefined, decoded: boolean): IPinActions {
  const {
    notice, setNotice
  } = useEditorNotice();

  const [
    mode,
    setMode
  ] = useState<TMode>();

  const savingRef = useRef(false);

  const openingRef = useRef(false);

  const {
    pin
  } = window.deskHub;

  const text = state?.card?.text;

  const thumb = state?.thumb;

  const run = useCallback(
      async (action: TPinCommand, delta?: number): Promise<void> => {
        if (mode === "annotate" || openingRef.current) {
          return;
        }

        try {
          setNotice("");

          switch (action) {
            case "close": {
              pin.close();

              return;
            }
            case "copy": {
              if (text) {
                await window.deskHub.copyText(text);
              } else {
                await window.deskHub.copyImage(await pin.image());
              }

              setNotice(t("screenshot:copied"));

              return;
            }
            case "save": {
              if (savingRef.current || text) {
                return;
              }

              savingRef.current = true;

              try {
                if (await window.deskHub.saveImage(await pin.image(), "png")) {
                  setNotice("图片已保存");
                }
              } finally {
                savingRef.current = false;
              }

              return;
            }
            case "paste": {
              await pin.add({
                kind: "clipboard"
              });

              return;
            }
            case "edit": {
              pin.menu();

              return;
            }
            case "crop":
            case "region":
            case "pick":
            case "annotate":
            case "size": {
              if (action !== "size" && !decoded) {
                setNotice("正在载入贴图，请稍后再试");

                return;
              }

              openingRef.current = true;

              try {
                if (thumb && action !== "size") {
                  await pin.change({
                    kind: "thumb"
                  });
                }

                if (action === "annotate") {
                  await pin.workspace(true);
                }

                setMode(action);
              } finally {
                openingRef.current = false;
              }

              return;
            }
            case "actual":
            case "reset":
            case "zoom":
            case "opacity":
            case "toggle": {
              const view = await pin.adjust(action, delta);

              if (action === "toggle") {
                setNotice(view.pinned ? t("screenshot:pinned") : "已取消置顶");
              } else {
                setNotice(action === "opacity" ? `不透明度 ${Math.round(view.opacity * 100)}%` : `${Math.round(view.scale * 100)}%`);
              }

              return;
            }
            case "card":
            case "resize":
            case "background": {
              return;
            }
            default: {
              await pin.change({
                kind: action
              });
            }
          }
        } catch (error) {
          setNotice(describeError(error));
        }
      },
      [
        pin,
        mode,
        decoded,
        text,
        thumb,
        setNotice
      ]
  );

  useEffect(() => {
    return pin.onCommand(run);
  }, [
    pin,
    run
  ]);

  return {
    notice,
    setNotice,
    run,
    mode,
    cancel: () => {
      setMode(undefined);
    }
  };
}
