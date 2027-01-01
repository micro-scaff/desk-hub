/**
 * 管理录制工作区、回放和编辑器之间的状态切换。
 */
import {
  useEffect,
  useLayoutEffect,
  useState
} from "react";

import t from "@/i18";

import type {
  IRecording,
  IFlow,
  ISettingsState,
  IHistoryView
} from "../types";
import initialDraft from "../utils/editor/initialDraft";
import useSetup from "./useSetup";
import devices from "../services/audio/devices";
import useRecording from "./useRecording";

const api = window.deskHub.recorder;

/**
 * 保管历史导航和自动识别进度，录制失败时保持原始素材可访问。
 * @param active 当前工具是否可见。
 * @returns 当前页面数据和导航操作。
 */
export default function useWorkspace(active:boolean):{
state: ISettingsState;
record: IFlow;
locked: boolean;
item?: IRecording;
setItem: (value:IRecording | undefined)=>void;
history?: IHistoryView;
setHistory: (value?: IHistoryView)=>void;
reviewing: boolean;
setReviewing: (open: boolean) => void;
trial?: IRecording;
setTrial: (value:IRecording | undefined)=>void;
busy: boolean;
notice: string;
setNotice: (value:string)=>void;
} {
  const [
    item,
    setItem
  ] = useState<IRecording>();

  const [
    trial,
    setTrial
  ] = useState<IRecording>();

  const [
    reviewing,
    setReviewing
  ] = useState(false);

  const [
    history,
    setHistory
  ] = useState<IHistoryView>();

  const [
    busy,
    setBusy
  ] = useState(false);

  const [
    notice,
    setNotice
  ] = useState("");

  const record = useRecording((next, test, automatic, reason) => {
    if(test) {
      setTrial(next);
      setReviewing(true);

      return;
    }

    setTrial(undefined);
    setNotice(reason ?? "");

    if(!automatic) {
      setItem(next);

      return;
    }

    setBusy(true);
    void api.transcribe(next.id, "video").then(async cues => {
      if(cues.length === 0) {
        throw new Error(t("recorder:editNoVoice"));
      }

      next.draft = {
        ...initialDraft(next),
        cues
      };
      await api.saveDraft(next.id, next.draft);
    }).catch(error => {
      setNotice(reason ? `${reason} ${String(error)}` : String(error));
    }).finally(() => {
      setBusy(false);
      setItem(next);
    });
  });

  const {
    phase, warn, stop
  } = record;

  const locked = Boolean(phase) || busy;

  const state = useSetup(warn);

  const {
    echo, denoise
  } = state.value;

  useLayoutEffect(() => {
    devices.session(Boolean(phase), echo, denoise);
  }, [
    phase,
    echo,
    denoise
  ]);

  useLayoutEffect(() => {
    return () => {
      devices.session(false, true, true);
    };
  }, []);

  useEffect(() => {
    if(phase !== "preview") {
      return;
    }

    function check():void {
      if(!active || document.hidden) {
        void stop();
      }
    }

    check();
    document.addEventListener("visibilitychange", check);

    return () => {
      document.removeEventListener("visibilitychange", check);
    };
  }, [
    active,
    phase,
    stop
  ]);

  return {
    state,
    record,
    locked,
    item,
    setItem,
    history,
    setHistory,
    reviewing,
    setReviewing,
    trial,
    setTrial,
    busy,
    notice,
    setNotice
  };
}
