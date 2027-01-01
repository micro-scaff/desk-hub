/**
 * 管理录制任务的启动、停止与保存状态。
 */
import {
  useCallback,
  useRef,
  useState
} from "react";

import useControls from "./useControls";
import prepare from "../services/prepare";
import type {
  IFlow,
  IRecording,
  IStatus,
  TAction,
  IConfig
} from "../types";
import capture from "../services/capture";
import message from "../utils/message";

type TJob = Awaited<ReturnType<typeof capture>>;
const api = window.deskHub.recorder;

/**
 * 协调预约、试录、录制和收尾，切换工具时保留会话并在组件卸载时释放设备。
 * @param open 将录制结果和可选的自动停止原因交给编辑器或试听区。
 * @returns 录制状态和操作方法。
 */
export default function useRecording(open:(item:IRecording, trial:boolean, automatic:boolean, reason?: string)=>void):IFlow {
  const jobRef = useRef<TJob | undefined>(undefined);

  const pendingRef = useRef<AbortController | undefined>(undefined);

  const stoppingRef = useRef(false);

  const intentRef = useRef({
    test: false,
    automatic: false
  });

  const [
    phase,
    setPhase
  ] = useState("");

  const [
    failure,
    setFailure
  ] = useState("");

  const [
    status,
    setStatus
  ] = useState<IStatus>();

  const [
    stream,
    setStream
  ] = useState<MediaStream>();

  const warn = useCallback((value:unknown):void => {
    setFailure(value instanceof Error ? value.message : String(value));
  }, []);

  /**
   * 结束当前任务并等待最后一个分块写入。
   * @param reason 自动停止时需要在编辑器保留的提示。
   * @returns 保存并释放设备后完成。
   */
  async function stop(reason?: string): Promise<void> {
    if(pendingRef.current) {
      pendingRef.current.abort();

      return;
    }

    if(stoppingRef.current || !jobRef.current) {
      return;
    }

    stoppingRef.current = true;
    setPhase(message("saving"));

    try{
      const item = await jobRef.current.close();

      if(item) {
        open(item, intentRef.current.test, intentRef.current.automatic, reason);
      }
    }catch(error) {
      warn(error);
    } finally{
      jobRef.current = undefined;
      setPhase("");
      setStream(undefined);
      setStatus(undefined);
      stoppingRef.current = false;
    }
  }

  function action(name:TAction):void {
    if(name === "stop") {
      void stop();
    } else if([
      "draw",
      "restore",
      "hide"
    ].includes(name)) {
      api.action(name);
    } else if(jobRef.current) {
      void jobRef.current.action(name).catch(warn);
    }
  }

  useControls(action, stop);

  async function run(settings: IConfig, mode:"record" | "test" | "preview"):Promise<void> {
    if(pendingRef.current || jobRef.current || stoppingRef.current) {
      return;
    }

    const control = new AbortController();

    pendingRef.current = control;
    const {
      signal
    } = control;

    const trial = mode === "test";

    const preview = mode === "preview";

    setFailure("");
    setPhase(message("opening"));
    intentRef.current = {
      test: trial,
      automatic: settings.auto
    };

    try{
      await prepare(settings, mode, signal, setPhase);

      if(signal.aborted) {
        setPhase("");

        return;
      }

      setPhase(message("opening"));
      const recording = await capture(settings, {
        warn,
        end: stop,
        status: setStatus
      });

      jobRef.current = recording;

      if(!signal.aborted && !preview) {
        await recording.start(trial, signal);
      }

      pendingRef.current = undefined;

      if(signal.aborted) {
        await stop();

        return;
      }

      setStream(recording.preview);
      setPhase(preview ? "preview" : "recording");
    }catch(error) {
      pendingRef.current = undefined;

      if(jobRef.current) {
        await stop();
      }

      if(!signal.aborted) {
        warn(error);
      }

      setPhase("");
    }finally{
      pendingRef.current = undefined;
    }
  }

  return {
    phase,
    error: failure,
    warn,
    stream,
    status,
    run,
    stop,
    action
  };
}
