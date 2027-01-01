/**
 * 连接采集会话与指针、标注、应用声音和字幕。
 */
import type {
  IFrame,
  ISession,
  ICallbacks,
  IOptions
} from "../types";
import appStream from "./appStream";
import annotationLayers from "./annotationLayers";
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

  const annotations = annotationLayers();

  let pointer:IFrame = {};

  const unwatch = api.signal(data => {
    pointer = data;
  });

  const unmark = api.marks(annotations.commit);

  const undraft = api.onDraft(annotations.update);

  /**
   * 结束本次录制的声音采集及所有画面事件监听。
   * @returns {void} 无返回值。
   */
  function release():void {
    application?.close();

    unwatch();
    unmark();
    undraft();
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

      /**
       * 在实际合成时读取最新的笔迹、鼠标和字幕。
       * @param width 有效画面宽度，单位为像素。
       * @param height 有效画面高度，单位为像素。
       * @returns 当前帧的叠加内容。
       */
      frame(width, height) {
        return {
          ...pointer,
          ...annotations.frame(width, height),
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
