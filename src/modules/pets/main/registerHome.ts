/**
 * 注册宠物档案读取、庭院操作和桌面受限互动入口。
 */
import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import {
  readData,
  writeData
} from "@/platform/storage";
import kinds from "@/modules/pets/species/kinds";

import type {
  IPetHome,
  IPetReaction,
  TPetAction,
  TPetKind
} from "../types";
import {
  careDuration,
  carePet,
  createPet,
  getGrowth,
  isCareAction,
  petRules,
  parseHome,
  recordUse
} from "../domain";
import type IReminderHost from "../reminders/main/IReminderHost";
import careStatus from "../reminders/main/careStatus";
import type IAvatarSelection from "../contracts/IAvatarSelection";
import prepareSelection from "../config/prepareSelection";
import registerInteraction from "./registerInteraction";
import requirePet from "./requirePet";

/**
 * 庭院与照顾提示共用结算过程，桌面窗口不能直接写入档案。
 * @param main 主窗口。
 * @param desktop 获取当前浮层。
 * @param enabled 是否启用宠物工具。
 * @param apply 保存并广播档案。
 * @returns 仅供主进程在照顾气泡通过校验后调用的入口。
 */
export default function registerHome(
    main: BrowserWindow, desktop: () => BrowserWindow | undefined, enabled: () => boolean,
    apply: (home: IPetHome, kind: TPetKind, action: TPetAction, reaction?: IPetReaction) => void
): IReminderHost["care"] {
  function authorize(sender: WebContents): void {
    if (!enabled() || (sender !== main.webContents && sender !== desktop()?.webContents)) {
      throw new Error("请从宠物页面查看档案。");
    }
  }

  /**
   * 根据最新档案校验漫游名额并保存本次操作。
   * @param kind 目标宠物。
   * @param action 庭院或照顾操作。
   * @param name 改名时提交的名字。
   * @param prompted 是否来自桌面照顾请求。
   * @returns 已保存的档案，忽略过期请求时返回当前档案。
   */
  function update(kind: TPetKind, action: TPetAction, name?: string, prompted = false): IPetHome {
    const now = Date.now();

    const home = parseHome(readData("pets"), now);

    if (action === "adopt" && !prompted) {
      if (home[kind] === undefined) {
        home[kind] = createPet(kind, now);
        apply(home, kind, action);
      }

      return home;
    }

    const previous = requirePet(home, kind, action);

    if (prompted && (!previous.roaming || careStatus.current(kind))) {
      return home;
    }

    const before = getGrowth(previous, home.usage);

    const next = carePet(previous, action, now, name);

    home[kind] = next;
    let reaction: IPetReaction | undefined;

    if (isCareAction(action)) {
      home.usage = recordUse(home.usage, now);
      reaction = {
        kind,
        pose: action,
        gain: next.xp - previous.xp,
        advanced: getGrowth(next, home.usage).stage > before.stage,
        until: now + careDuration(action)
      };
    }

    apply(home, kind, action, reaction);

    return home;
  }

  registerInteraction(main, desktop, enabled, apply, update);
  ipcMain.handle("pets:avatar", ({
    sender
  }, kind: TPetKind, avatar: IAvatarSelection) => {
    if (!enabled() || main.isDestroyed() || sender !== main.webContents || !kinds.includes(kind)) {
      throw new Error("请在主窗口选择要编辑的宠物。");
    }

    const selection = prepareSelection(avatar);

    const home = parseHome(readData("pets"), Date.now());

    requirePet(home, kind).avatar = selection;
    apply(home, kind, "avatar");
  });
  ipcMain.handle("pets:reaction", ({
    sender
  }, kind: TPetKind) => {
    authorize(sender);

    return kinds.includes(kind) ? careStatus.current(kind) : undefined;
  });
  ipcMain.handle("pets:scale", ({
    sender
  }, kind: TPetKind, scale: number) => {
    if (!enabled() || sender !== main.webContents || !kinds.includes(kind)
      || !Number.isSafeInteger(scale) || scale < 50 || scale > 180) {
      throw new Error("请在主窗口设置 50% 至 180% 的宠物大小。");
    }

    const home = parseHome(readData("pets"), Date.now());

    requirePet(home, kind).desktopScale = scale;
    apply(home, kind, "avatar");
  });
  ipcMain.handle("pets:read", ({
    sender
  }) => {
    authorize(sender);
    const saved = readData("pets");

    const home = parseHome(saved, Date.now());

    if (saved === null) {
      writeData("pets", home);
    }

    return home;
  });
  ipcMain.handle("pets:update", ({
    sender
  }, kind: TPetKind, action: TPetAction, name?: string) => {
    if (!enabled() || sender !== main.webContents || !kinds.includes(kind)) {
      throw new Error("请在主窗口选择要照顾的宠物。");
    }

    return update(kind, action, name);
  });

  return (kind, action) => {
    if (!enabled() || !desktop()?.isVisible() || !kinds.includes(kind)) {
      return;
    }

    if (action === "missedFeed") {
      const home = parseHome(readData("pets"), Date.now());

      const pet = home[kind];

      if (pet?.roaming && pet.xp > 0 && petRules.reminders.missedFeedXp > 0) {
        pet.xp = Math.max(0, pet.xp - petRules.reminders.missedFeedXp);
        apply(home, kind, action);
      }

      return;
    }

    update(kind, action, undefined, true);
  };
}
