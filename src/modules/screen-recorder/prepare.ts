import type config from "./config";
import message from "./message";
import checkEngine from "./checkEngine";

/**
 * 检查录制配置，等待倒计时或预约时间，期间不打开设备。
 * @param settings 录制参数。
 * @param mode 录制或试录、预览。
 * @param signal 取消信号。
 * @param setPhase 显示剩余时间。
 * @returns 到达计划时间或用户取消时完成。
 */
export default async function prepare(settings:ReturnType<typeof config>, mode:"record" | "test" | "preview", signal:AbortSignal, setPhase:(phase:string)=>void):Promise<void> {
  if(settings.mode === "region" && !settings.region) {
    throw new Error(message("areaRequired"));
  }

  if(!settings.sourceId && (settings.mode !== "audio" || settings.system)) {
    throw new Error(message("unknown"));
  }

  if((settings.mode === "audio" || settings.live || settings.auto) && !settings.system && !settings.mic) {
    throw new Error(message("micRequired"));
  }

  const preview = mode === "preview";

  if(!preview && (settings.live || settings.auto)) {
    await checkEngine();
  }

  const when = mode === "record" && settings.schedule ? Date.parse(settings.schedule) : 0;

  if(when && when <= Date.now()) {
    throw new Error(message("invalidTime"));
  }

  const delay = preview || mode === "test" ? 0 : settings.countdown * 1000;

  const end = when || Date.now() + delay;

  if(end > Date.now()) {
    await new Promise<void>(resolve => {
      const tick = ():void => {
        const ms = end - Date.now();

        if(signal.aborted || ms <= 0) {
          resolve();

          return;
        }

        setPhase(ms > delay ? `${message("waiting") } ${ new Date(end).toLocaleString()}` : `${message("countdown") } ${ Math.ceil(ms / 1000)}`);
        window.setTimeout(tick, 150);
      };

      tick();
    });
  }

}
