/** 核对提醒来源和令牌并处理用户选择。 */
import {
  ipcMain
} from "electron";

import type ICard from "../domain/ICard";
import type TDecision from "../domain/TDecision";
import type RestClock from "../domain/RestClock";
import type AgendaQueue from "../domain/AgendaQueue";
import careStatus from "./careStatus";
import type IReminderHost from "../../types/host/IReminderHost";

interface IProps {
  host: IReminderHost;
  queue: AgendaQueue;
  clock: RestClock;
  read: () => ICard | undefined;
  display: (next?: ICard) => void;
  tick: () => void;
}

/**
 * 只处理来自当前授权窗口且令牌仍有效的操作。
 * @param props 气泡状态和调度入口。
 * @param props.host 当前应用宿主。
 * @param props.queue 事务队列。
 * @param props.clock 休息计时器。
 * @param props.read 读取当前气泡。
 * @param props.display 更新气泡。
 * @param props.tick 重新检查是否可展示新的提醒。
 * @returns {void} 无返回值。
 */
export default function registerDecisions({
  host, queue, clock, read, display, tick
}: IProps): void {
  host.main.webContents.ipc.on("pets:reminderFocus", (_event, token: number, active: boolean) => {
    if (read()?.token === token && typeof active === "boolean") {
      host.desktop()?.webContents.send("pets:reminderFocus", token, active);
    }
  });

  ipcMain.on("pets:decide", ({
    sender
  }, token: number, action: TDecision) => {
    const card = read();

    if (!card || card.token !== token || (sender !== host.desktop()?.webContents && sender !== host.main.webContents)) {
      return;
    }

    if (card.mode === "care" && card.care) {
      const visible = host.enabled().pets && host.desktop()?.isVisible() && careStatus.roaming(card.kind);

      if (visible && card.care === "feed" && action === "dismiss") {
        careStatus.missed(card.kind);
      }

      if (visible && action === "care" && !careStatus.current(card.kind)) {
        try {
          host.care(card.kind, card.care);
        } catch (error) {
          console.warn(error);
          display({
            ...card,
            token: -card.token,
            care: undefined
          });

          return;
        }
      }
    } else if (card.mode === "agenda") {
      queue.decide(card.items, Date.now(), action === "later");
      const item = card.items.find(entry => {
        return entry.type === action;
      });

      if (item) {
        host.open(item);
      }
    } else if (card.mode === "rest") {
      clock.decide(action === "later");

      if (action === "accept") {
        display({
          ...card,
          token: -card.token,
          mode: "accepted",
          later: false
        });

        return;
      }
    }

    display();
    tick();
  });
}
