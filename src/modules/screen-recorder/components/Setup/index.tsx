/**
 * 组合录制取景器、音轨与当前设置侧栏。
 */
import {
  Activity
} from "react";

import useMaskEditor from "../../hooks/useMaskEditor";
import MaskPanel from "./MaskPanel";
import type {
  ISettingsState,
  IFlow,
  IRecording
} from "../../types";
import Advanced from "./Advanced";
import Audio from "./Audio";
import Preview from "./Preview";
import Modes from "./Modes";
import TrialReview from "./TrialReview";
import styles from "./studio.module.css";

interface IProps {
  state: ISettingsState;
  record: IFlow;
  locked: boolean;
  active: boolean;
  trial?: IRecording;
  onClose: () => void;
  onEdit: () => void;
  onSettings: () => void;
}

/**
 * 将模式、取景、试录回放和音轨放在同一侧，选项页独立滚动。
 * @param props 采集状态、录制参数及回放操作。
 * @returns 录屏工作区主体。
 */
export default function Setup(props: IProps): React.JSX.Element {
  const {
    state, record, locked, active, trial, onClose, onEdit, onSettings
  } = props;

  const {
    value, source, sources, preset, refresh
  } = state;

  const {
    stream, status, warn
  } = record;

  const setup = {
    value,
    change: state.change,
    warn,
    onSettings
  };

  const editor = useMaskEditor(setup, source, !locked && !trial);

  return (
    <div
      className={styles.layout}
      inert={locked}>
      <div className={styles.left}>
        <Modes
          value={value.mode}
          change={mode => {
            onClose();
            state.change({
              mode
            });
          }} />

        <div className={styles.stage}>
          {trial ? (
            <TrialReview
              key={trial.id}
              item={trial}
              active={active}
              onEdit={onEdit}
              onClose={onClose} />
          ) : (
            <Preview
              key={value.mode}
              {...setup}
              source={source}
              editor={editor}
              sources={sources}
              needsAccess={state.needsAccess}
              stream={stream}
              status={status}
              reload={() => {
                return refresh(value.mode === "window");
              }} />
          )}
        </div>

        <div className={styles.audio}>
          <Audio
            {...setup}
            value={status ? {
              ...value,
              mic: status.mic,
              system: status.system
            } : value}
            appSupported={source?.appSupported}
            levels={status?.levels} />
        </div>
      </div>

      <Activity mode={editor.active ? "hidden" : "visible"}>
        <Advanced
          key={value.mode}
          {...setup}
          change={patch => {
            if(trial) {
              onClose();
            }

            state.change(patch);
          }}
          preset={name => {
            onClose();
            preset(name);
          }}
          showSource={onClose} />
      </Activity>

      {editor.active && <MaskPanel editor={editor} />}
    </div>
  );
}
