/** 跟踪系统锁屏和休眠事件对桌面浮层的影响。 */
import {
  app,
  powerMonitor
} from "electron";

/**
 * 锁屏与休眠可互相嵌套，最后一个暂停原因解除后再交还浮层。
 * @param hide 借用截图期间的临时隐藏机制。
 * @returns {void} 无返回值，应用退出时解除监听。
 */
export default function watchSleep(hide:(signal:AbortSignal)=>boolean):void {
  const paused = new Map<string, AbortController>();

  const pause = (key:string):void => {
    if (paused.has(key)) {
      return;
    }

    const controller = new AbortController();

    paused.set(key, controller);
    hide(controller.signal);
  };

  const resume = (key:string):void => {
    paused.get(key)?.abort();
    paused.delete(key);
  };

  const suspend = ():void => {
    pause("sleep");
  };

  const wake = ():void => {
    resume("sleep");
  };

  const lock = ():void => {
    pause("lock");
  };

  const unlock = ():void => {
    resume("lock");
  };

  powerMonitor.on("suspend", suspend);
  powerMonitor.on("resume", wake);
  powerMonitor.on("lock-screen", lock);
  powerMonitor.on("unlock-screen", unlock);
  app.once("before-quit", () => {
    powerMonitor.off("suspend", suspend);
    powerMonitor.off("resume", wake);
    powerMonitor.off("lock-screen", lock);
    powerMonitor.off("unlock-screen", unlock);
  });
}
