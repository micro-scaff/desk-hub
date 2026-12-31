import type {
  ICue
} from "../types";

/**
 * 将混音按语音片段在本地排队识别，累积跟不上的片段时提示改用录后识别。
 * @param warn 识别异常说明。
 * @returns 接收采样、读取当前字幕和收尾的方法。
 */
export default function live(warn:(error:unknown)=>void):{pcm: (samples:Float32Array)=>void;
current: ()=>string;
finish: ()=>Promise<ICue[]>;} {
  const cues:ICue[] = [];

  let buffer:Float32Array[] = [];

  let count = 0;

  let offset = 0;

  let pending = 0;

  let queue = Promise.resolve();

  let failed = false;

  let text = "";

  let expires = 0;

  function flush():void {
    if(!count) {
      return;
    }

    const data = new Float32Array(count);

    let i = 0;

    for(const block of buffer) {
      data.set(block, i);i += block.length;
    }

    const start = offset;

    offset += count / 16_000;
    const end = offset;

    count = 0;
    buffer = [];

    if(pending >= 3) {
      warn(new Error("实时转写速度不足，请录后重新识别完整字幕。"));

      return;
    }

    pending++;
    queue = queue.then(async () => {
      if(failed) {
        return;
      }

      const output = await window.deskHub.recorder.live(data);

      const result = output.trim();

      if(result) {
        cues.push({
          start,
          end,
          text: result
        });
        text = result;
        expires = Date.now() + 3900;
      }
    }).catch(error => {
      failed = true;
      warn(error);
    }).finally(() => {
      pending--;
    });
  }

  return {
    pcm(data:Float32Array) {
      if(failed) {
        return;
      }

      buffer.push(data);
      count += data.length;

      if(count >= 48_000) {
        flush();
      }
    },
    current: () => {
      return Date.now() < expires ? text : "";
    },
    async finish() {
      flush();
      await queue;

      return cues;
    }
  };
}
