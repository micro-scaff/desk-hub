import {
  useCallback,
  useRef,
  useEffect,
  useState
} from "react";

import {
  describeError
} from "@/shared/utils/image";

import type {
  TPinCommand
} from "../types";
import useEditorNotice from "./useEditorNotice";

interface IPinActions {
  notice: string;
  pinned: boolean;
  run: (action: TPinCommand, delta?: number) => Promise<void>;
}

/** 复制和保存使用原始标注 PNG，不会把悬浮按钮、缩放或窗口透明度写进图片。 */
export default function usePinCommands(blob?: Blob): IPinActions {
  const {
    notice, setNotice
  } = useEditorNotice();

  const [
    pinned,
    setPinned
  ] = useState(true);

  const savingRef = useRef(false);

  const run = useCallback(
      async (action: TPinCommand, delta?: number): Promise<void> => {
        const {
          pin
        } = window.deskHub;

        try {
          if (action === "close") {
            pin.close();
          } else if (action === "copy" && blob) {
            await window.deskHub.copyImage(new Uint8Array(await blob.arrayBuffer()));
            setNotice("图片已复制");
          } else if (action === "save" && blob) {
            if (savingRef.current) {
              return;
            }

            savingRef.current = true;

            try {
              if (await window.deskHub.saveImage(new Uint8Array(await blob.arrayBuffer()), "png")) {
                setNotice("图片已保存");
              }
            } finally {
              savingRef.current = false;
            }
          } else if (blob) {
            const view = await pin.adjust(action, delta);

            setPinned(view.pinned);

            if (action === "toggle") {
              setNotice(view.pinned ? "已置顶" : "已取消置顶");
            } else if (action === "opacity") {
              setNotice(`不透明度 ${Math.round(view.opacity * 100)}%`);
            } else {
              setNotice(`${Math.round(view.scale * 100)}%`);
            }
          }
        } catch (error) {
          setNotice(describeError(error));
        }
      },
      [
        blob,
        setNotice
      ]
  );

  useEffect(() => {
    function keyDown(event: KeyboardEvent): void {
      const cmd = event.ctrlKey || event.metaKey;

      let action: TPinCommand;

      if (event.key === "Escape") {
        action = "close";
      } else if (cmd && event.code === "KeyS") {
        action = "save";
      } else if (cmd && event.code === "KeyC") {
        action = "copy";
      } else if (!cmd && event.code === "KeyT") {
        action = "toggle";
      } else if (event.key === "0") {
        action = "reset";
      } else if (event.key === "1") {
        action = "actual";
      } else {
        return;
      }

      event.preventDefault();

      if (!event.repeat) {
        void run(action);
      }
    }

    const off = window.deskHub.pin.onCommand(action => {
      void run(action);
    });

    window.addEventListener("keydown", keyDown);

    return () => {
      off();
      window.removeEventListener("keydown", keyDown);
    };
  }, [
    run
  ]);

  return {
    notice,
    pinned,
    run
  };
}
