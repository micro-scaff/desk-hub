/** 隔离宠物主进程的系统调用，按解析后的模块地址拦截不同层级的相对导入。 */
import {
  registerHooks
} from "node:module";

const root = new URL("../../src/modules/pets/", import.meta.url);

const desktop = new URL("petDesktop.mjs", import.meta.url).href;

const storage = new URL("services/storage/index.ts", root).href;

const panel = new URL("platform/windows/configureMacPanel.ts", root).href;

const pointer = new URL("platform/pointer/watchRightClick.ts", root).href;

/**
 * 为桌面或提醒测试注册 Electron、内存档案和原生窗口替身。
 * @param reminders 是否使用带提醒计时器的 Electron 模拟器。
 * @returns 加载业务模块后可注销的解析钩子。
 */
export default function mockPetMain(reminders = false) {
  const electron = reminders ? new URL("petReminders.mjs", import.meta.url).href : desktop;

  return registerHooks({

    /**
     * 模拟主进程依赖。成长测试中的笔记工具仍使用宿主存储。
     * @param id 导入标识。
     * @param context Node 提供的模块解析环境。
     * @param next 执行原有路径和别名解析的函数。
     * @returns 原模块或测试替身的加载信息。
     */
    resolve(id, context, next) {
      if (id === "electron") {
        return {
          shortCircuit: true,
          url: electron
        };
      }

      const resolved = next(id, context);

      const notes = id === "@/platform/storage" && context.parentURL?.includes("/src/modules/notes/");

      if (resolved.url === storage || resolved.url === panel || notes) {
        return {
          shortCircuit: true,
          url: desktop
        };
      }

      if (resolved.url === pointer) {
        const source = `export {watchRightClick as default} from ${JSON.stringify(desktop)};`;

        return {
          shortCircuit: true,
          url: `data:text/javascript,${encodeURIComponent(source)}`
        };
      }

      return resolved;
    }
  });
}
