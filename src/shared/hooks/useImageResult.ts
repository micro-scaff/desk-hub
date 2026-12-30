import {
  useEffect,
  useState
} from "react";

import {
  describeError
} from "../utils/image";

type TRender = (signal: AbortSignal) => Promise<HTMLCanvasElement> | HTMLCanvasElement;

interface IResult {
  render?: TRender;
  canvas?: HTMLCanvasElement;
  error: string;
  busy: boolean;
}

/**
 * 合并连续的滑块调整。换图或参数变化后，旧画布和迟到的计算结果都不能用于导出。
 * @param render 根据当前输入生成结果画布的函数。
 * @returns 最新画布、处理中状态和失败原因。
 */
export default function useImageResult(render?: TRender): IResult {
  const [
    result,
    setResult
  ] = useState<IResult>({
    error: "",
    busy: false
  });

  useEffect(() => {
    const task = new AbortController();

    async function run(): Promise<void> {
      try {
        const canvas = await render?.(task.signal);

        if (!task.signal.aborted) {
          setResult({
            render,
            canvas,
            error: "",
            busy: false
          });
        }
      } catch (error) {
        if (!task.signal.aborted) {
          setResult({
            render,
            error: describeError(error),
            busy: false
          });
        }
      }
    }

    const timer = window.setTimeout(() => {
      void run();
    }, 85);

    return () => {
      window.clearTimeout(timer);
      task.abort();
    };
  }, [
    render
  ]);

  return render === result.render
    ? result
    : {
      busy: Boolean(render),
      error: ""
    };
}
