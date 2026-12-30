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
  IPet,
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
import prepareSelection from "./prepareSelection";

/**
 * 只允许修改已领养的宠物，避免从外观或偏好入口隐式创建档案。
 * @param home 当前已校验的家庭档案。
 * @param kind 已通过物种清单校验的标识。
 * @returns 已领养宠物在当前快照中的记录。
 */
function requirePet(home: IPetHome, kind: TPetKind): IPet {
  const pet = home[kind];

  if (!pet) {
    throw new Error("请先在庭院领养这只宠物。");
  }

  return pet;
}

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

    const previous = requirePet(home, kind);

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
