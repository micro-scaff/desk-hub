import {
  app
} from "electron";

import {
  readData,
  writeData
} from "@/platform/storage";

import {
  parseHome
} from "../../domain";
import type ICard from "../domain/ICard";
import notifyWindows from "./notifyWindows";
import registerDecisions from "./registerDecisions";
import type IReminderSettings from "../../settings/IReminderSettings";
import AgendaQueue from "../domain/AgendaQueue";
import CarePrompts from "./CarePrompts";
import careStatus from "./careStatus";
import type IReminderHost from "./IReminderHost";
import registerIdle from "./registerIdle";
import readOptions from "../../settings/readOptions";

interface IService {
  tick: () => void;
  reload: () => void;
}

/**
 * 运行时只有一张主动提示，事务优先。所有动作从当前窗口的当前气泡接收。
 * @param host 系统窗口、已启用工具与待提醒事项。
 * @returns 设置变化和导入时的同步入口。
 */
export default function registerPetReminders(host: IReminderHost): IService {
  const queue = new AgendaQueue(Date.now());

  const prompts = new CarePrompts();

  const idle = registerIdle(tick);

  let options = readOptions();

  let current: ICard | undefined;

  let sequence = 0;

  function display(next?: ICard): void {
    if (current === next || JSON.stringify(current) === JSON.stringify(next)) {
      return;
    }

    current = next;
    notifyWindows(host, next);
  }

  function tick(): void {
    const enabled = host.enabled();

    const win = host.desktop();

    const active = enabled.pets && Boolean(win) && (careStatus.cat || careStatus.dog);

    if (!enabled.pets || !options.rest) {
      idle.clock.reset();
    }

    const available = active ? [
      ...(enabled.tasks && options.tasks ? host.items.tasks : []),
      ...(enabled.calendar && options.calendar ? host.items.calendar : [])
    ] : [];

    const now = Date.now();

    if (current && careStatus[current.kind] === false && current.mode === "agenda") {
      queue.decide(current.items, now, false);
    }

    const due = queue.poll(available, now, active);

    const sleeping = idle.sleeping();

    const ready = enabled.pets && options.rest && !sleeping && idle.sample();

    const visible = active && !sleeping && Boolean(win?.isVisible());

    careStatus.settle(visible && options.care, host.care);

    if (!visible) {
      prompts.pause();
      display();

      return;
    }

    if (due.length > 0) {
      prompts.pause();
      const previous = current?.mode === "agenda" && careStatus[current.kind] === true ? current : undefined;

      display({
        token: previous?.token ?? ++sequence,
        mode: "agenda",
        kind: previous?.kind ?? (careStatus.cat ? "cat" : "dog"),
        later: true,
        items: options.showTitle ? due : due.map(item => {
          return {
            ...item,
            title: ""
          };
        })
      });

      return;
    }

    if (careStatus.cat && options.rest && current?.mode === "accepted") {
      return;
    }

    if (careStatus.cat && current?.mode === "rest" && idle.clock.due) {
      return;
    }

    if (!ready || !careStatus.cat || careStatus.current("cat")) {
      const card = options.care ? prompts.poll(current, sequence + 1) : undefined;

      if (card && card !== current) {
        sequence++;
      }

      display(card);

      return;
    }

    prompts.pause();
    display({
      token: ++sequence,
      mode: "rest",
      kind: "cat",
      later: idle.clock.later,
      items: []
    });
  }

  registerDecisions({
    host,
    queue,
    clock: idle.clock,
    read: () => {
      return current;
    },
    display,
    tick
  });

  host.main.webContents.ipc.handle("pets:options", (_event, next?: IReminderSettings) => {
    if (next && host.enabled().pets) {
      const home = parseHome(readData("pets"), Date.now());

      home.reminders = readOptions(next);
      writeData("pets", home);
      options = home.reminders;
      tick();
    }

    return {
      options,
      available: idle.available(),
      card: current
    };
  });
  const timer = setInterval(tick, 1000);

  app.once("will-quit", () => {
    clearInterval(timer);
  });

  return {
    tick,
    reload: () => {
      careStatus.reactions.clear();
      careStatus.deadlines.clear();
      display();

      try {
        const home = parseHome(readData("pets"), Date.now());

        options = readOptions(home.reminders);
        careStatus.home = home;
      } catch {
        careStatus.home = undefined;
      }

      tick();
    }
  };
}
