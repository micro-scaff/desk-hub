import type {
  IStatus,
  ICapture,
  TAction
} from "./types";
import type config from "./config";
import prepareCapture from "./prepareCapture";
import openSession from "./openSession";
import live from "./live";
import spaceMonitor from "./spaceMonitor";

type TConfig = ReturnType<typeof config>;

const api = window.deskHub.recorder;

/**
 * 启动一次采集，持续写入三个同步轨道，预览模式只打开设备。
 * @param options 已确认的录制设置。
 * @param events 界面状态和异常回调。
 * @param events.status 更新界面状态。
 * @param events.warn 提示设备异常。
 * @param events.end 结束录制。
 * @returns 预览流、录制启停及查询方法。
 */
export default async function capture(options:TConfig, events:{
 status: (status:IStatus)=>void;
 warn: (message:string)=>void;
 end: ()=>void;
 }):Promise<ICapture> {
  let id = "";

  let bytes = 0;

  let started = 0;

  let paused = 0;

  let notice = "";

  let expiry = 0;

  let settings = options;

  let levels = [
    0,
    0
  ];

  function warn(error:unknown):void {
    notice = error instanceof Error ? error.message : String(error);
    events.warn(notice);
    expiry = Date.now() + 6000;
  }

  const captions = live(warn);

  const audioOnly = options.mode === "audio";

  function elapsed():number {
    return started ? ((paused || performance.now()) - started) / 1000 : 0;
  }

  const {
    session, release
  } = await openSession(options, {
    async chunk(track, data) {
      await api.chunk(id, track, data);
      bytes += data.length;
    },
    levels(system, mic) {
      levels = [
        system,
        mic
      ];
    },
    warning: warn,
    ended: events.end,
    pcm: captions.pcm
  }, captions.current);

  let deadline = 0;

  const space = spaceMonitor(warn, events.end);

  function update():void {
    const seconds = elapsed();

    const status:IStatus = {
      seconds,
      paused: Boolean(paused),
      system: settings.system,
      mic: settings.mic,
      audioOnly,
      subtitle: captions.current(),
      notice: Date.now() < expiry ? notice : "",
      bytes,
      remaining: bytes ? Math.max(0, Math.floor(space.read() * seconds / bytes)) : 0,
      levels
    };

    events.status(status);

    if(!started) {
      return;
    }

    api.update(status);

    if(deadline && seconds >= deadline) {
      events.end();

      return;
    }

    space.refresh();
  }

  const timer = window.setInterval(update, 140);

  async function action(name:TAction):Promise<void> {
    if(name === "pause") {
      if(paused) {
        started += performance.now() - paused;
        paused = 0;
        session.resume();
      } else{
        paused = performance.now();
        session.pause();
      }
    }else if(name === "system" || name === "mic") {
      const next = {
        ...settings,
        [name]: name === "system" ? !settings.system : !settings.mic
      };

      try{
        await session.update(next);
        settings = next;
      }catch(error) {
        warn(error);
      }
    }

    update();
  }

  return {
    preview: session.preview,
    action,
    async start(trial:boolean, signal:AbortSignal) {
      await space.check();
      signal.throwIfAborted();
      deadline = trial ? 5 : options.duration * 60;
      id = await api.begin(audioOnly);
      signal.throwIfAborted();
      await prepareCapture(options);
      signal.throwIfAborted();
      await session.start();
      started = performance.now();
    },
    async close() {
      space.stop();
      const duration = elapsed();

      try{
        await session.stop().catch(warn);
      }finally{
        window.clearInterval(timer);
        release();
        await api.release();
      }

      if(!id) {
        return;
      }

      if(!bytes) {
        await api.remove(id);

        return;
      }

      const cues = await captions.finish();

      return api.finish(id, duration, options.live && options.burnLive && !audioOnly ? [] : cues, options.systemVolume, options.micVolume);
    }
  };
}
