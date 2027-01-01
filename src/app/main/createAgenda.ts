/** 协调日历、待办和桌宠提醒的加载与更新。 */
import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import type IReminderHost from "@/modules/pets/reminders/main/IReminderHost";
import type IDueItem from "@/modules/pets/reminders/domain/IDueItem";
import registerPetReminders from "@/modules/pets/reminders/main/registerPetReminders";
import {
  registerReminders
} from "@/modules/tasks/main";
import {
  readData
} from "@/platform/storage";
import type {
  ISettings
} from "@/settings/schema";

import agendaItems from "./agendaItems";

type TSource = IDueItem["type"];

interface IAgenda {
  start: (main: BrowserWindow, care: IReminderHost["care"]) => void;
  update: (type: TSource, value: unknown) => void;
  updateTasks: (value: unknown) => void;
  setEnabled: (next: ISettings["enabled"]) => void;
  reload: () => void;
}

/**
 * 连接工具存档、系统待办通知、主动导航和宠物提示。两种提醒渠道独立。
 * @param showMain 用户选择查看后才唤起主窗口。
 * @param desktop 读取当前宠物浮层。
 * @returns 工具开关、存档变化和导入后刷新入口。
 */
export default function createAgenda(showMain: (type: TSource) => void, desktop: () => BrowserWindow | undefined): IAgenda {
  let enabled: ISettings["enabled"];

  const items: Record<TSource, IDueItem[]> = {
    tasks: [],
    calendar: []
  };

  let service: ReturnType<typeof registerPetReminders> | undefined;

  // start 在同一轮启动中统一读取两类存档，系统通知无需再读一遍待办。
  const updateTasks = registerReminders(() => {
    showMain("tasks");
  }, () => {
    return enabled.tasks;
  }, false);

  function update(type: TSource, value: unknown): void {
    if (type === "tasks") {
      updateTasks(value);
    }

    try {
      items[type] = agendaItems(type, value);
    } catch {
      items[type] = [];
    }
  }

  function reload(): void {
    for (const type of [
      "tasks",
      "calendar"
    ] as const) {
      try {
        update(type, readData(type));
      } catch {
        update(type, null);
      }
    }

    service?.reload();
  }

  return {
    start: (main, care) => {
      service = registerPetReminders({
        main,
        desktop,
        care,
        items,
        enabled: () => {
          return enabled;
        },
        open: item => {
          if (enabled[item.type] !== true) {
            return;
          }

          showMain(item.type);

          if (items[item.type].every(entry => {
            return !(entry.id === item.id && entry.at === item.at);
          })) {
            void dialog.showMessageBox(main, {
              message: "事项已失效，请查看最新列表。"
            });

            return;
          }

          main.webContents.send("agenda:open", item.type, item.id);
        }
      });
      reload();
    },
    setEnabled: next => {
      enabled = next;
      service?.tick();
    },
    update,
    updateTasks,
    reload
  };
}
