/** 驱动桌宠事务、休息和照顾提醒，统一分配气泡。 */
import {
  app
} from "electron";

import {
  readHome,
  writeHome
} from "../../services/storage";
import parseHome from "../../domain/home/parseHome";
import type ICard from "../domain/ICard";
import notifyWindows from "./notifyWindows";
import registerDecisions from "./registerDecisions";
import type IReminderSettings from "../../settings/IReminderSettings";
import AgendaQueue from "../domain/AgendaQueue";
import sameAgenda from "../domain/sameAgenda";
import CarePrompts from "./CarePrompts";
import careStatus from "./careStatus";
import type IReminderHost from "../../types/host/IReminderHost";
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

  /**
   * 按现有提醒节拍检查事务与照顾状态，未变化的事务直接复用。
   * @returns {void} 无返回值。
   */
  function tick(): void {
    const enabled = host.enabled();

    const win = host.desktop();

    const free = careStatus.companion(true);

    const companion = free ?? careStatus.companion(false);

    const active = enabled.pets && Boolean(win) && Boolean(companion);

    if (!enabled.pets || !options.rest) {
      idle.clock.reset();
    }

    const tasks = enabled.tasks && options.tasks ? host.items.tasks : undefined;

    const calendar = enabled.calendar && options.calendar ? host.items.calendar : undefined;

    const due = queue.pollSources(tasks, calendar, Date.now(), active);

    const sleeping = idle.sleeping();

    const ready = enabled.pets && options.rest && !sleeping && idle.sample();

    const visible = active && !sleeping && Boolean(win?.isVisible());

    careStatus.settle(visible && options.care, host.care);

    if (!visible || !companion) {
      prompts.pause();
      display();

      return;
    }

    if (due.length > 0) {
      prompts.pause();
      const previous = current?.mode === "agenda" && careStatus.roaming(current.kind) ? current : undefined;

      if (!options.showTitle || previous?.items !== due) {
        display({
          token: previous && sameAgenda(previous.items, due) ? previous.token : ++sequence,
          mode: "agenda",
          kind: previous?.kind ?? companion,
          later: true,
          items: options.showTitle ? due : due.map(item => {
            return {
              ...item,
              title: ""
            };
          })
        });
      }

      return;
    }

    if (current?.mode === "accepted" && options.rest && careStatus.roaming(current.kind)) {
      return;
    }

    if (current?.mode === "rest" && idle.clock.due && careStatus.roaming(current.kind) && !careStatus.current(current.kind)) {
      return;
    }

    if (!ready || !free) {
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
      kind: free,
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
      const home = parseHome(readHome(), Date.now());

      home.reminders = readOptions(next);
      writeHome(home);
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
        const home = parseHome(readHome(), Date.now());

        options = readOptions(home.reminders);
        careStatus.home = home;
      } catch {
        careStatus.home = undefined;
      }

      tick();
    }
  };
}
