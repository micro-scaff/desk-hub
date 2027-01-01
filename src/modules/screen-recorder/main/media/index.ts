/**
 * 注册录制素材、存储和转写服务的主进程接口。
 */
import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  join
} from "node:path";

import type {
  IMedia
} from "../../types";
import guardExit from "../guardExit";
import preferences from "./preferences";
import recordingStore from "./recordingStore";
import registerPlayback from "./registerPlayback";
import silences from "./silences";
import waveform from "./waveform";
import waveformCache from "./waveformCache";
import speech from "./speech";
import exportMedia from "./exportMedia";

/**
 * 将分轨存储、预览协议、录制历史、编辑和离线识别服务绑定至主窗口。
 * @param main 唯一有权触发录屏文件及模型操作的主窗口。
 * @returns {void} 无返回值。
 */
export default function registerMedia(main: BrowserWindow): void {
  const root = join(app.getPath("userData"), "screen-recorder");

  const prefs = preferences(main, root, app.getPath("videos"));

  const preferred = (): Promise<string> => {
    return prefs.directory(false);
  };

  const store = recordingStore(root, preferred);

  const web = main.webContents;

  const dispose = registerPlayback(web.session.protocol, store.file);

  const guard = guardExit(main);

  const peaks = waveformCache(waveform);

  const api: IMedia = {
    ...store.methods,
    ...prefs,
    async begin(audioOnly) {
      guard.start();

      try{
        return await store.methods.begin(audioOnly);
      }catch(error) {
        guard.end();

        throw error;
      }
    },
    async finish(...args) {
      try{
        return await store.methods.finish(...args);
      }finally{
        guard.end();
      }
    },
    async remove(id) {
      try{
        await store.methods.remove(id);
      }finally{
        guard.end();
      }
    },
    async transcribe(id, track) {
      const {
        path
      } = await store.file(id, track);

      return speech(await prefs.engine(), path);
    },
    async live(data) {
      if (!(data instanceof Float32Array)) {
        throw new TypeError("实时转写仅接受音频采样。");
      }

      // 避免静音段触发推理并产生虚假的语句。
      if (data.length < 1600 || data.every(value => {
        return Math.abs(value) <= 0.002;
      })) {
        return "";
      }

      const result = await speech(await prefs.engine(), data);

      return result.map(cue => {
        return cue.text;
      }).join(" ");
    },

    /**
     * 缓存命中前仍校验素材编号和轨道，避免返回已删除的内容。
     * @param id 录制编号。
     * @param track 要查看的音轨。
     * @returns 该音轨的波形峰值。
     */
    async waveform(id, track) {
      const {
        path
      } = await store.file(id, track);

      const {
        duration
      } = await store.get(id);

      return peaks(path, duration);
    },
    async detectSilence(id, minimum) {
      const {
        path
      } = await store.file(id, "video");

      return silences(path, minimum);
    },
    exportMedia(id, options) {
      return exportMedia(main, store, id, options);
    }
  };

  for (const [
    key,
    task
  ] of Object.entries(api)) {
    web.ipc.handle(`recorder:${key}`, (event, ...args: unknown[]) => {
      if (event.senderFrame !== web.mainFrame) {
        throw new Error("仅主窗口可处理录制素材。");
      }

      return Reflect.apply(task, undefined, args);
    });
  }

  web.on("render-process-gone", store.abandon);
  web.on("did-start-navigation", (_event, _url, inPlace, mainFrame) => {
    if (mainFrame && !inPlace) {
      store.abandon();
    }
  });
  main.once("closed", dispose);
}
