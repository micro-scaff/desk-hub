import {
  useEffect
} from "react";

import type TPinCommand from "../types/TPinCommand";

const keys: Record<string, TPinCommand> = {
  KeyE: "annotate",
  KeyT: "toggle",
  KeyR: "right",
  KeyG: "gray",
  KeyI: "invert",
  KeyM: "thumb",
  Digit0: "reset",
  Digit1: "actual"
};

export default function usePinKeys(run: (action: TPinCommand) => Promise<void>, mode: string | undefined, text: string | undefined, setMode: (value: undefined) => void): void {
  const {
    pin
  } = window.deskHub;

  useEffect(() => {
    if (mode === "annotate") {
      return;
    }

    function keyDown(event: KeyboardEvent): void {
      if (event.defaultPrevented || event.isComposing || document.querySelector("[data-floating-panel]")) {
        return;
      }

      if (event.key === "Escape" && mode) {
        event.preventDefault();
        setMode(undefined);

        return;
      }

      if (mode) {
        return;
      }

      if (event.target instanceof Element && event.target.closest("input,textarea")) {
        if (event.key === "Escape" && event.target instanceof HTMLElement) {
          event.target.blur();
        }

        return;
      }

      const cmd = event.ctrlKey || event.metaKey;

      let action: TPinCommand | undefined;

      if (event.key === "Escape") {
        action = "close";
      } else if (cmd) {
        if (event.code === "KeyC") {
          action = "copy";
        } else if (event.code === "KeyS") {
          action = "save";
        } else if (event.code === "KeyZ" && !text) {
          action = "undo";
        }
      } else {
        action = keys[event.code];

        if (text && action !== "toggle" && action !== "reset" && action !== "actual" && action !== "thumb") {
          return;
        }
      }

      if (action) {
        event.preventDefault();

        if (!event.repeat) {
          void run(action);
        }
      }
    }

    const off = pin.onCommand(action => {
      void run(action);
    });

    window.addEventListener("keydown", keyDown);

    return () => {
      off();
      window.removeEventListener("keydown", keyDown);
    };
  }, [
    run,
    pin,
    mode,
    text,
    setMode
  ]);
}
