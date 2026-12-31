import type {
  IFrame,
  ISession,
  ICallbacks,
  IOptions
} from "../types";
import appStream from "./appStream";
import paint from "../utils/paint";
import createRecorder from "../recorder";

const api = window.deskHub.recorder;

/**
 * 打开录制输入与标注图层，失败时释放所有已开启的设备。
 * @param options 录制来源与画面参数。
 * @param callbacks 轨道与设备事件。
 * @param subtitle 获取最近的实时字幕。
 * @returns 可关闭的录制会话。
 */
export default async function openSession(options:IOptions, callbacks:Omit<ICallbacks, "frame" | "appStream">, subtitle:()=>string):Promise<{session: ISession;
release: ()=>void;}> {
  let application:Awaited<ReturnType<typeof appStream>> | undefined;

  const overlay = document.createElement("canvas");

  overlay.width = 1920;
  overlay.height = 1080;
  let pointer:IFrame = {};

  const unwatch = api.signal(data => {
    pointer = data;
  });

  const unmark = api.marks(marks => {
    paint(overlay, marks);
  });

  function release():void {
    application?.close();

    unwatch();
    unmark();
  }

  try{
    await api.select(options.sourceId);
    const session = await createRecorder(options, {
      async appStream() {
        if(!application?.stream.active) {
          application?.close();
          application = await appStream();
        }

        return application.stream;
      },
      ...callbacks,
      frame() {
        return {
          ...pointer,
          overlay,
          subtitle: subtitle()
        };
      }
    });

    return {
      session,
      release
    };
  }catch(error) {
    release();
    await api.release();

    throw error;
  }

}
